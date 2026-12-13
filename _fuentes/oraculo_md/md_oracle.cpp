// md_oracle - headless Elektron Machinedrum (SPS-1UW, OS 1.63) one-shot renderer.
//
// Boots the real firmware inside Gearmulator's md::Hardware (ColdFire + 2x DSP56303
// emulation), assigns a machine to track 1, sets its parameters over MIDI, triggers one
// hit with a MIDI note and writes the main A/B output as a 32-bit float WAV.
//
// GPL-3.0-or-later (links Gearmulator). Keep this a separate tool.

#include "mdLib/mdhardware.h"
#include "mdLib/mdstate.h"
#include "mdLib/mdromloader.h"
#include "mdLib/mdautomation.h"
#include "mdLib/mdsysexautomation.h"

#include "baseLib/filesystem.h"
#include "libresample/include/libresample.h"

#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdarg>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <iterator>
#include <map>
#include <memory>
#include <optional>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

#include <fcntl.h>
#include <unistd.h>

namespace
{
	using Bytes = std::vector<uint8_t>;
	FILE* g_out = stdout; // real stdout (emulator log noise is diverted to /dev/null)
	bool g_verbose = false;

	void info(const char* _fmt, ...)
	{
		va_list args;
		va_start(args, _fmt);
		std::vfprintf(stderr, _fmt, args);
		va_end(args);
	}

	[[noreturn]] void die(const std::string& _msg)
	{
		std::fprintf(stderr, "md_oracle: error: %s\n", _msg.c_str());
		std::exit(1);
	}

	Bytes loadFile(const std::string& _path)
	{
		std::ifstream in(_path, std::ios::binary);
		if(!in)
			return {};
		return {std::istreambuf_iterator<char>(in), std::istreambuf_iterator<char>()};
	}

	// ------------------------------------------------------------------ track params
	// Track parameter layout used by the MD kit and CC map: 24 per track.
	// 0..7  machine params (page 0, names depend on machine)
	// 8..15 page 1: AMD AMF EQF EQG FLTF FLTW FLTQ SRR
	// 16..23 page 2: DIST VOL PAN DEL REV LFOS LFOD LFOM
	struct TrackParamSpec
	{
		const char* option;	// CLI flag (without --)
		const char* alias;	// alternative flag
		int index;			// 8..23, or 24 = LEVEL
		int neutral;		// value used unless overridden
		const char* why;
	};

	// Neutral "dry machine" settings. Firmware NEW KIT values are printed by --list.
	const std::vector<TrackParamSpec> g_trackParams = {
		{"amd", "amd",  8,   0, "AM depth 0 (no amplitude modulation)"},
		{"amf", "amf",  9,   0, "AM freq (irrelevant when AMD=0)"},
		{"eqf", "eqf", 10,  64, "EQ freq (irrelevant when EQG=64)"},
		{"eqg", "eqg", 11,  64, "EQ gain 64 = 0 dB"},
		{"flf", "fltf",12,   0, "filter base 0 (HP fully open)"},
		{"flw", "fltw",13, 127, "filter width 127 (LP fully open)"},
		{"flq", "fltq",14,   0, "filter Q 0"},
		{"srr", "srr", 15,   0, "sample-rate reduction off"},
		{"dst", "dist",16,   0, "distortion off"},
		{"vol", "vol", 17, 127, "track volume max (firmware default)"},
		{"pan", "pan", 18,  64, "pan centre"},
		{"del", "dls", 19,   0, "delay (rhythm echo) send 0"},
		{"rev", "rvs", 20,   0, "reverb (gate box) send 0"},
		{"lfs", "lfos",21,  64, "LFO speed (irrelevant when LFOD=0)"},
		{"lfd", "lfod",22,   0, "LFO depth 0"},
		{"lfm", "lfom",23,   0, "LFO mix/shape blend (irrelevant when LFOD=0)"},
		{"lev", "level",24,100, "track level 100 (firmware NEW KIT default)"},
	};

	// ------------------------------------------------------------------ machine table
	struct MachineInfo
	{
		uint8_t id = 0;
		std::string raw;		// 5-char firmware name, e.g. TRXBD
		std::string name;		// display name, e.g. TRX-BD
		std::array<std::string, 8> params;
		std::array<uint8_t, 8> tableDefaults{};
	};

	std::string displayName(const std::string& _raw)
	{
		if(_raw.size() != 5 || _raw[3] == '-')
			return _raw;	// e.g. GND-- (empty track)
		return _raw.substr(0, 3) + "-" + _raw.substr(3);
	}

	std::string canon(std::string _s)
	{
		std::string r;
		for(char c : _s)
			if(c != '-' && c != '_' && c != ' ')
				r.push_back(static_cast<char>(std::toupper(static_cast<unsigned char>(c))));
		return r;
	}

	// ------------------------------------------------------------------ WAV
	bool writeWavFloat(const std::string& _path, const std::vector<std::vector<float>>& _ch,
		const uint32_t _sr)
	{
		const uint32_t channels = static_cast<uint32_t>(_ch.size());
		const uint32_t frames = channels ? static_cast<uint32_t>(_ch[0].size()) : 0;
		const uint32_t dataBytes = frames * channels * 4;
		std::ofstream o(_path, std::ios::binary);
		if(!o)
			return false;
		auto u32 = [&](uint32_t v) { o.write(reinterpret_cast<const char*>(&v), 4); };
		auto u16 = [&](uint16_t v) { o.write(reinterpret_cast<const char*>(&v), 2); };
		o.write("RIFF", 4); u32(4 + 26 + 12 + 8 + dataBytes); o.write("WAVE", 4);
		o.write("fmt ", 4); u32(18); u16(3); u16(static_cast<uint16_t>(channels)); u32(_sr);
		u32(_sr * channels * 4); u16(static_cast<uint16_t>(channels * 4)); u16(32); u16(0);
		o.write("fact", 4); u32(4); u32(frames);
		o.write("data", 4); u32(dataBytes);
		for(uint32_t i = 0; i < frames; ++i)
			for(uint32_t c = 0; c < channels; ++c)
				o.write(reinterpret_cast<const char*>(&_ch[c][i]), 4);
		return static_cast<bool>(o);
	}

	std::vector<float> resampleChannel(const std::vector<float>& _in, const double _factor)
	{
		if(_factor == 1.0)
			return _in;
		void* h = resample_open(1, _factor, _factor);
		const int fw = resample_get_filter_width(h);
		std::vector<float> in(_in);
		in.resize(in.size() + fw * 2, 0.0f); // flush tail
		std::vector<float> out(static_cast<size_t>(in.size() * _factor) + 64);
		int used = 0, inPos = 0, outPos = 0;
		while(true)
		{
			const int left = static_cast<int>(in.size()) - inPos;
			const int r = resample_process(h, _factor, in.data() + inPos, left, left == 0,
				&used, out.data() + outPos, static_cast<int>(out.size()) - outPos);
			inPos += used;
			if(r <= 0 && left == 0)
				break;
			if(r <= 0 && used == 0)
				break;
			outPos += std::max(0, r);
		}
		resample_close(h);
		out.resize(std::min<size_t>(outPos, static_cast<size_t>(std::llround(_in.size() * _factor))));
		return out;
	}

	// ------------------------------------------------------------------ MD sysex helpers
	constexpr uint8_t g_mdHeader[] = {0xf0, 0x00, 0x20, 0x3c, 0x02, 0x00};

	Bytes mdSysex(std::initializer_list<uint8_t> _body)
	{
		Bytes m(std::begin(g_mdHeader), std::end(g_mdHeader));
		m.insert(m.end(), _body.begin(), _body.end());
		m.push_back(0xf7);
		return m;
	}

	// Elektron 7-bit packing: one byte of MSBs (bit6 = first byte) then up to 7 bytes.
	Bytes decode7bit(const uint8_t* _p, const size_t _n)
	{
		Bytes out;
		for(size_t pos = 0; pos < _n;)
		{
			const uint8_t msb = _p[pos++];
			for(int b = 0; b < 7 && pos < _n; ++b)
			{
				uint8_t v = _p[pos++];
				if(msb & (1u << (6 - b)))
					v |= 0x80;
				out.push_back(v);
			}
		}
		return out;
	}

	struct KitState
	{
		uint8_t slot = 0;
		std::array<std::array<uint8_t, 24>, 16> params{};
		std::array<uint8_t, 16> levels{};
		std::array<uint32_t, 16> models{};
		std::array<uint8_t, 8> reverb{}, delay{}, eq{}, dynamix{};
		std::array<uint8_t, 16> trigGroup{}, muteGroup{};
		Bytes lfo;	// 16 x 36 decoded LFO blocks
		Bytes raw;
		size_t size = 0;
	};

	std::optional<KitState> parseKit(const synthLib::SMidiEvent& _ev)
	{
		const auto& m = _ev.sysex;
		if(!md::automation::sysex::parseKitDump(md::MachineModel::Machinedrum,
			md::automation::sysex::MessageView(m)))
			return std::nullopt;
		KitState k;
		k.size = m.size();
		k.slot = m[9];
		for(int t = 0; t < 16; ++t)
		{
			for(int p = 0; p < 24; ++p)
				k.params[t][p] = m[0x1a + t * 24 + p];
			k.levels[t] = m[0x19a + t];
		}
		const auto models = decode7bit(&m[0x1aa], 74);
		if(models.size() < 64)
			return std::nullopt;
		for(int t = 0; t < 16; ++t)
			k.models[t] = (uint32_t(models[t * 4]) << 24) | (uint32_t(models[t * 4 + 1]) << 16)
				| (uint32_t(models[t * 4 + 2]) << 8) | models[t * 4 + 3];
		// LFO block (16 x 36 bytes, 7-bit packed = 659 bytes) then 4 x 8 FX params.
		const size_t fx = 0x1f4 + 659;
		if(m.size() > fx + 32)
		{
			for(int i = 0; i < 8; ++i)
			{
				k.reverb[i] = m[fx + i];
				k.delay[i] = m[fx + 8 + i];
				k.eq[i] = m[fx + 16 + i];
				k.dynamix[i] = m[fx + 24 + i];
			}
			for(int t = 0; t < 16 && fx + 32 + 16 + t < m.size(); ++t)
			{
				k.trigGroup[t] = m[fx + 32 + t];
				k.muteGroup[t] = m[fx + 48 + t];
			}
		}
		k.lfo = decode7bit(&m[0x1f4], 659);
		k.raw.assign(m.begin(), m.end());
		return k;
	}

	// ------------------------------------------------------------------ the emulated MD
	class Machinedrum
	{
	public:
		Machinedrum(const std::string& _romPath, const std::string& _cachePath)
		{
			m_rom = loadFile(_romPath);
			if(m_rom.size() != md::g_romSize)
				die("ROM must be exactly 8 MiB: " + _romPath);
			if(!md::RomLoader::isRomForModel(m_rom, md::MachineModel::Machinedrum))
				die("ROM is not the supported Machinedrum SPS-1UW OS 1.63 image");

			Bytes flash, cache;
			if(!_cachePath.empty() && baseLib::filesystem::readFile(cache, _cachePath)
				&& md::decodeFactoryFlashCache(flash, cache, m_rom))
			{
				if(g_verbose) info("using UW factory flash cache %s\n", _cachePath.c_str());
			}
			else
			{
				// First run: let the firmware initialise the UW sample flash exactly as a
				// factory-fresh unit does, then cold-boot from the initialised image.
				info("first run: initialising UW flash (one-off, ~30 s)...\n");
				cache.clear();
				flash.clear();
				auto init = std::make_unique<md::Hardware>(m_rom, _romPath, md::MachineModel::Machinedrum);
				if(!init->isValid())
					die("emulator rejected ROM");
				uint32_t frames = 0;
				while(!init->isFactoryFlashReadyForReboot() && frames < md::g_samplerate * 40)
				{
					init->advance(128);
					frames += 128;
				}
				if(!init->isFactoryFlashReadyForReboot())
					die("UW flash initialisation did not finish");
				flash = init->copyFlashData();
				cache = init->copyFactoryFlashCache();
				if(cache.empty())
					md::encodeFactoryFlashCache(cache, flash, m_rom);
				if(!_cachePath.empty() && !cache.empty())
				{
					baseLib::filesystem::createDirectory(baseLib::filesystem::getPath(_cachePath));
					if(baseLib::filesystem::writeFile(_cachePath, cache))
						info("stored UW factory flash cache: %s\n", _cachePath.c_str());
				}
			}

			m_hw = std::make_unique<md::Hardware>(m_rom, _romPath, md::MachineModel::Machinedrum,
				Bytes{}, std::shared_ptr<md::FrontPanelPublisher>{}, flash, cache);
			if(!m_hw->isValid())
				die("emulator rejected ROM");

			for(auto& b : m_scratch)
				b.resize(g_block);

			const auto t0 = std::chrono::steady_clock::now();
			uint32_t frames = 0;
			while(!m_hw->isFirmwareMidiReady() && frames < md::g_samplerate * 30)
				frames += run(g_block);
			if(!m_hw->isFirmwareMidiReady())
				die("firmware never became MIDI-ready");
			// MIDI-ready is far too early: the OS still shows the splash, prepares the UW
			// flash and loads samples (~12 s emulated). Wait for the main UI frame (top and
			// bottom LCD rows fully lit), then settle.
			uint32_t uiFrames = 0;
			while(!mainUiVisible() && uiFrames < md::g_samplerate * 60)
				uiFrames += run(md::g_samplerate / 4);
			if(!mainUiVisible())
				die("firmware never reached its main screen");
			run(md::g_samplerate / 2);
			m_bootSeconds = (frames + uiFrames) / double(md::g_samplerate) + 0.5;
			drainMidiOut();
			if(g_verbose)
				info("booted: MIDI ready after %.2f s emulated, %.2f s wall\n",
					frames / double(md::g_samplerate),
					std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count());

			// Query current global/kit through the firmware's own SysEx interface.
			const auto gstat = query(md::automation::sysex::statusRequest(md::MachineModel::Machinedrum,
				md::automation::sysex::StatusParameter::Global), 0x72);
			if(!gstat)
				die("firmware did not answer the global status request");
			const auto gdump = query(md::automation::sysex::globalRequest(
				md::MachineModel::Machinedrum, gstat->sysex[8]), 0x50);
			if(!gdump)
				die("firmware did not answer the global dump request");
			const auto g = md::automation::sysex::parseGlobalDump(md::MachineModel::Machinedrum,
				md::automation::sysex::MessageView(gdump->sysex));
			if(!g)
				die("could not parse global dump");
			m_baseChannel = g->baseChannel == 0x7f ? 0 : g->baseChannel;
			// Global dump: 0x0a..0x19 drum routing (output per track), 0x1a..0xac the
			// 128-entry note->track keymap (7-bit packed). Find the note for track 1.
			m_trigNote = 36;
			const auto& gd = gdump->sysex;
			if(gd.size() > 0xad)
			{
				for(int t = 0; t < 16; ++t)
					m_routing[t] = gd[0x0a + t];
				const auto keymap = decode7bit(&gd[0x1a], 0xad - 0x1a);
				m_keymap.assign(keymap.begin(), keymap.begin() + std::min<size_t>(128, keymap.size()));
				for(size_t note = 0; note < keymap.size() && note < 128; ++note)
					if(keymap[note] == 0)
					{
						m_trigNote = static_cast<uint8_t>(note);
						break;
					}
			}
			const auto kstat = query(md::automation::sysex::statusRequest(md::MachineModel::Machinedrum,
				md::automation::sysex::StatusParameter::Kit), 0x72);
			if(!kstat)
				die("firmware did not answer the kit status request");
			m_kitSlot = kstat->sysex[8];
			if(g_verbose)
			{
				info("global slot %u, base channel %u, track-1 trig note %u, kit %u, routing:",
					gstat->sysex[8], m_baseChannel + 1, m_trigNote, m_kitSlot);
				for(auto r : m_routing)
					info(" %u", r);
				info("\n");
			}
			readMachineTable();

			// Master effects. Track sends are 0, so the Gate Box reverb and Rhythm Echo
			// delay never see the oracle track; EQ and Dynamix sit on the main output and
			// are forced to the factory NEW KIT values (flat EQ, GAIN 127, comp MIX 0).
			for(uint8_t i = 0; i < 8; ++i)
				send(mdSysex({0x5f, i, g_masterEq[i]}));
			send(mdSysex({0x60, 7, 0}));
			// No LFO anywhere in the kit may reach track 1: zero every track's LFO depth.
			for(uint8_t t = 0; t < 16; ++t)
				setParam(t, 22, 0);
			flushMidi(4096);
			if(const auto k = dumpKit())
			{
				m_masterEq = k->eq;
				m_dynamix = k->dynamix;
				for(int i = 0; i < 8; ++i)
					if(k->eq[i] != g_masterEq[i])
						die("master EQ readback mismatch");
				if(k->dynamix[7] != 0)
					die("dynamix MIX readback mismatch");
			}
		}

		static constexpr std::array<uint8_t, 8> g_masterEq{64, 64, 64, 64, 64, 64, 64, 127};
		std::array<uint8_t, 8> m_masterEq{}, m_dynamix{};

		// Advance the machine by _frames, capturing main A/B into _dst (optional).
		uint32_t run(uint32_t _frames, std::vector<float>* _l = nullptr, std::vector<float>* _r = nullptr)
		{
			uint32_t done = 0;
			while(done < _frames)
			{
				const uint32_t n = std::min(g_block, _frames - done);
				synthLib::TAudioOutputs outs{};
				for(size_t c = 0; c < 6; ++c)
					outs[c] = m_scratch[c].data();
				m_hw->processAudio(outs, n, 0);
				if(_l)
					_l->insert(_l->end(), m_scratch[0].begin(), m_scratch[0].begin() + n);
				if(_r)
					_r->insert(_r->end(), m_scratch[1].begin(), m_scratch[1].begin() + n);
				for(size_t c = 2; c < 6; ++c)
					for(uint32_t i = 0; i < n; ++i)
						m_otherPeak = std::max(m_otherPeak, std::abs(m_scratch[c][i]));
				done += n;
			}
			return done;
		}

		void drainMidiOut()
		{
			std::vector<synthLib::SMidiEvent> ev;
			m_hw->readMidiOut(ev);
		}

		void send(const Bytes& _sysex)
		{
			synthLib::SMidiEvent ev(synthLib::MidiEventSource::Host);
			ev.sysex.assign(_sysex.begin(), _sysex.end());
			m_hw->sendMidi(ev);
		}

		void send(uint8_t _a, uint8_t _b, uint8_t _c)
		{
			m_hw->sendMidi(synthLib::SMidiEvent(synthLib::MidiEventSource::Host, _a, _b, _c));
		}

		// Wait until the emulated MIDI UART has consumed everything, then settle.
		void flushMidi(uint32_t _settle = 1024)
		{
			for(int i = 0; i < 20000 && !m_hw->isMidiIngressIdle(); ++i)
				run(64);
			run(_settle);
		}

		std::optional<synthLib::SMidiEvent> query(const Bytes& _req, uint8_t _replyCmd,
			uint32_t _timeoutFrames = md::g_samplerate * 3)
		{
			drainMidiOut();
			send(_req);
			for(uint32_t f = 0; f < _timeoutFrames; f += 256)
			{
				run(256);
				std::vector<synthLib::SMidiEvent> ev;
				m_hw->readMidiOut(ev);
				for(auto& e : ev)
					if(e.sysex.size() > 7 && std::equal(std::begin(g_mdHeader), std::end(g_mdHeader),
						e.sysex.begin()) && e.sysex[6] == _replyCmd)
						return e;
			}
			return std::nullopt;
		}

		bool mainUiVisible() const
		{
			const auto p = m_hw->getFrontPanelSnapshot();
			for(uint32_t x = 0; x < md::FrontPanel::g_lcdWidth; ++x)
				if(!p.getLcdPixel(x, 0) || !p.getLcdPixel(x, md::FrontPanel::g_lcdHeight - 1))
					return false;
			return true;
		}

		double bootSeconds() const { return m_bootSeconds; }

		void savePgm(const std::string& _fn)
		{
			auto p = m_hw->getFrontPanelSnapshot();
			std::ofstream o(_fn, std::ios::binary);
			o << "P5\n128 64\n255\n";
			for(uint32_t y = 0; y < 64; ++y)
				for(uint32_t x = 0; x < 128; ++x)
					o.put(p.getLcdPixel(x, y) ? '\0' : '\xff');
		}

		// Diagnostic: the stored kit in any slot, raw SysEx (no store first).
		std::optional<synthLib::SMidiEvent> rawKit(const uint8_t _slot)
		{
			flushMidi(4096);
			return query(md::automation::sysex::kitRequest(md::MachineModel::Machinedrum, _slot), 0x52);
		}

		std::optional<KitState> dumpKit()
		{
			// KIT REQUEST returns the stored kit, not the edit buffer: store first (the
			// emulated patch RAM only; nothing is written back to disk).
			send(md::automation::sysex::kitSave(md::MachineModel::Machinedrum, m_kitSlot));
			flushMidi(4096);
			const auto ev = query(md::automation::sysex::kitRequest(md::MachineModel::Machinedrum,
				m_kitSlot), 0x52);
			if(!ev)
				return std::nullopt;
			return parseKit(*ev);
		}

		void assignMachine(const uint8_t _track, const uint8_t _id)
		{
			// MD OS 1.63 SysEx ASSIGN MACHINE (0x5B): track, machine, UW-table flag.
			const uint8_t uw = _id >= 128 ? 1 : 0;
			send(mdSysex({0x5b, _track, static_cast<uint8_t>(_id & 0x7f), uw}));
			flushMidi(2048);
		}

		void setParam(const uint8_t _track, const int _index, const uint8_t _value)
		{
			md::automation::ParameterChange c;
			c.track = _track;
			c.value = _value;
			if(_index == 24)
			{
				c.page = md::automation::machinedrum::Level;
				c.index = 0;
			}
			else
			{
				c.page = static_cast<uint8_t>(_index / 8);
				c.index = static_cast<uint8_t>(_index % 8);
			}
			const auto cc = md::automation::encodeParameterChange(md::MachineModel::Machinedrum, c,
				m_baseChannel);
			if(!cc)
				die("cannot encode CC");
			send((*cc)[0], (*cc)[1], (*cc)[2]);
		}

		// Returns the peak still present after choking (should be 0).
		float chokeTrack(const uint8_t _track)
		{
			assignMachine(_track, 1);	// GND-SN
			setParam(_track, 1, 0);		// DEC 0
			setParam(_track, 17, 0);	// VOL 0
			flushMidi(256);
			noteOn(1);
			run(4096);
			assignMachine(_track, 0);	// GND--
			float pk = 1;
			for(int i = 0; i < 64 && pk >= 1e-6f; ++i)
			{
				std::vector<float> l, r;
				run(2048, &l, &r);
				pk = 0;
				for(size_t k = 0; k < l.size(); ++k)
					pk = std::max({pk, std::abs(l[k]), std::abs(r[k])});
			}
			return pk;
		}

		void noteOn(const uint8_t _vel, const int _note = -1)
		{
			send(static_cast<uint8_t>(0x90 | m_baseChannel), _note >= 0 ? static_cast<uint8_t>(_note) : m_trigNote, _vel);
		}

		const std::vector<MachineInfo>& machines() const { return m_machines; }
		const std::vector<std::string>& trackParamNames() const { return m_trackNames; }
		const std::vector<uint8_t>& newKitTrackDefaults() const { return m_trackDefaults; }
		uint8_t baseChannel() const { return m_baseChannel; }
		uint8_t trigNote() const { return m_trigNote; }
		uint8_t routing(int _t) const { return m_routing[_t]; }
		const Bytes& keymap() const { return m_keymap; }
		float otherOutputsPeak() const { return m_otherPeak; }
		void resetOtherPeak() { m_otherPeak = 0; }
		md::Hardware& hw() { return *m_hw; }

		const MachineInfo* find(const std::string& _name) const
		{
			const auto want = canon(_name);
			for(const auto& m : m_machines)
				if(canon(m.name) == want)
					return &m;
			char* end = nullptr;
			const long id = std::strtol(_name.c_str(), &end, 10);
			if(end && *end == 0)
				for(const auto& m : m_machines)
					if(m.id == id)
						return &m;
			return nullptr;
		}

	private:
		uint8_t ram8(uint32_t _offset) { return m_hw->getUC().read8(0x200000 + _offset); }

		// The OS unpacks its machine table into main RAM at boot. Each 86-byte record:
		// [0..1] engine info, [2] machine id, [3..7] name, [8..39] 8x4-char param names,
		// [40..47] param defaults, ..., [85] 0x20.
		void readMachineTable()
		{
			Bytes ram(0x100000);
			for(uint32_t i = 0; i < ram.size(); ++i)
				ram[i] = ram8(i);
			const char key[] = "TRXBD";
			auto it = std::search(ram.begin(), ram.end(), key, key + 5);
			if(it == ram.end())
				die("machine table not found in firmware RAM");
			constexpr size_t R = 0x56;
			auto valid = [&](size_t _rec)
			{
				if(_rec + R > ram.size())
					return false;
				for(int i = 3; i < 8; ++i)
				{
					const char c = static_cast<char>(ram[_rec + i]);
					if(!((c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '-'))
						return false;
				}
				for(int i = 8; i < 40; ++i)	// param names: printable or NUL
				{
					const uint8_t c = ram[_rec + i];
					if(c != 0 && (c < 0x20 || c > 0x7e))
						return false;
				}
				return true;
			};
			size_t rec = static_cast<size_t>(it - ram.begin()) - 3;
			while(rec >= R && valid(rec - R))
				rec -= R;
			for(; valid(rec); rec += R)
			{
				MachineInfo m;
				m.id = ram[rec + 2];
				m.raw.assign(reinterpret_cast<const char*>(&ram[rec + 3]), 5);
				m.name = displayName(m.raw);
				for(int p = 0; p < 8; ++p)
				{
					std::string n(reinterpret_cast<const char*>(&ram[rec + 8 + p * 4]), 4);
					n = n.substr(0, n.find('\0'));
					m.params[p] = n;
					m.tableDefaults[p] = ram[rec + 40 + p];
				}
				m_machines.push_back(m);
			}
			// Track parameter names: "AMD\0AMF\0...LFOM" followed by NEW KIT defaults.
			const char tkey[] = "AMD\0AMF\0EQF\0EQG\0";
			auto ti = std::search(ram.begin(), ram.end(), tkey, tkey + 16);
			if(ti != ram.end())
			{
				for(int i = 0; i < 16; ++i)
				{
					std::string n(reinterpret_cast<const char*>(&*(ti + i * 4)), 4);
					m_trackNames.push_back(n.substr(0, n.find('\0')));
				}
				for(int i = 0; i < 16; ++i)
					m_trackDefaults.push_back(*(ti + 64 + i));
			}
		}

		static constexpr uint32_t g_block = 256;
		Bytes m_rom;
		std::unique_ptr<md::Hardware> m_hw;
		std::array<std::vector<float>, 6> m_scratch;
		uint8_t m_baseChannel = 0;
		uint8_t m_trigNote = 36;
		uint8_t m_kitSlot = 0;
		double m_bootSeconds = 0;
		std::array<uint8_t, 16> m_routing{};
		Bytes m_keymap;
		float m_otherPeak = 0;
		std::vector<MachineInfo> m_machines;
		std::vector<std::string> m_trackNames;
		std::vector<uint8_t> m_trackDefaults;
	};

	// ------------------------------------------------------------------ render job
	struct Job
	{
		std::string machine;
		std::array<int, 8> p{-1, -1, -1, -1, -1, -1, -1, -1};
		std::map<int, int> track;	// index (8..24) -> value
		int vel = 127;
		int note = -1;	// override trigger note (default: firmware keymap note of track 1)
		double len = 2.0;
		uint32_t preroll = 2048;
		uint32_t sr = 44100;
		bool mono = false;
		bool verify = true;
		std::string out = "out.wav";
		std::vector<Bytes> rawSysex;	// --sysex HEX (diagnostics), sent before params
	};

	struct RenderResult
	{
		bool ok = false;
		std::string error;
		std::array<uint8_t, 8> machineDefaults{};
		std::array<uint8_t, 8> machineUsed{};
		std::array<uint8_t, 17> trackUsed{};
		uint32_t triggerSample = 0;
		uint8_t kitLevelBefore = 0;
		float residualBefore = 0;
		float prerollPeak = 0;
		float tailPeak = 0;
		int64_t onsetSample = -1;
		float peak = 0, rms = 0;
		bool stereoIdentical = true;
		double wallSeconds = 0, audioSeconds = 0;
	};

	int parseValue(const std::string& _flag, const char* _v)
	{
		char* end = nullptr;
		const long v = std::strtol(_v, &end, 10);
		if(!end || *end || v < 0 || v > 127)
			die("value for --" + _flag + " must be 0..127");
		return static_cast<int>(v);
	}

	// Parse render options from argv-style tokens. Returns false on unknown option.
	void parseJobArgs(Job& _job, const std::vector<std::string>& _a, size_t _from)
	{
		for(size_t i = _from; i < _a.size(); ++i)
		{
			std::string f = _a[i];
			if(f.rfind("--", 0) != 0)
				die("unexpected argument: " + f);
			f = f.substr(2);
			auto next = [&]() -> const char*
			{
				if(i + 1 >= _a.size())
					die("missing value for --" + f);
				return _a[++i].c_str();
			};
			if(f == "machine") { _job.machine = next(); continue; }
			if(f == "out") { _job.out = next(); continue; }
			if(f == "vel") { _job.vel = parseValue(f, next()); continue; }
			if(f == "note") { _job.note = parseValue(f, next()); continue; }
			if(f == "len") { _job.len = std::atof(next()); continue; }
			if(f == "preroll") { _job.preroll = static_cast<uint32_t>(std::atol(next())); continue; }
			if(f == "sr") { _job.sr = static_cast<uint32_t>(std::atol(next())); continue; }
			if(f == "mono") { _job.mono = true; continue; }
			if(f == "no-verify") { _job.verify = false; continue; }
			if(f == "sysex")
			{
				const std::string hex = next();
				Bytes b;
				for(size_t k = 0; k + 1 < hex.size(); k += 2)
					b.push_back(static_cast<uint8_t>(std::stoul(hex.substr(k, 2), nullptr, 16)));
				_job.rawSysex.push_back(b);
				continue;
			}
			if(f.size() == 2 && f[0] == 'p' && f[1] >= '1' && f[1] <= '8')
			{
				_job.p[f[1] - '1'] = parseValue(f, next());
				continue;
			}
			bool found = false;
			for(const auto& t : g_trackParams)
				if(f == t.option || f == t.alias)
				{
					_job.track[t.index] = parseValue(f, next());
					found = true;
					break;
				}
			if(!found)
				die("unknown option --" + f);
		}
		if(_job.len <= 0 || _job.len > 60)
			die("--len must be in (0, 60]");
		if(_job.sr < 8000 || _job.sr > 192000)
			die("--sr must be 8000..192000");
	}

	RenderResult render(Machinedrum& _md, const Job& _job)
	{
		RenderResult r;
		const auto t0 = std::chrono::steady_clock::now();
		const MachineInfo* mi = _md.find(_job.machine);
		if(!mi)
		{
			r.error = "unknown machine '" + _job.machine + "' (see --list)";
			return r;
		}
		constexpr uint8_t track = 0;

		// 1) Choke whatever is still ringing on track 1. Assigning a new machine does
		//    NOT stop the running voice (a DEC=127 tail would bleed into the next render),
		//    but a new trigger does: retrigger the track as GND-SN with DEC 0 at VOL 0,
		//    then park it on GND-- and wait for digital silence.
		r.residualBefore = _md.chokeTrack(track);

		// 2) Assign the machine and read back what the firmware loaded.
		_md.assignMachine(track, mi->id);
		const auto loaded = _md.dumpKit();
		if(g_verbose && _job.rawSysex.size())
		{
			const auto k = _md.dumpKit();
			info("after raw sysex: EQ");
			for(auto x : k->eq) info(" %u", x);
			info(" dynamix");
			for(auto x : k->dynamix) info(" %u", x);
			info(" reverb");
			for(auto x : k->reverb) info(" %u", x);
			info(" delay");
			for(auto x : k->delay) info(" %u", x);
			info("\n");
		}
		if(g_verbose && loaded)
		{
			auto pr = [](const char* n, const std::array<uint8_t, 8>& v)
			{
				info("%s:", n);
				for(auto x : v) info(" %u", x);
				info("\n");
			};
			pr("kit reverb(gate box)", loaded->reverb);
			pr("kit delay(rhythm echo)", loaded->delay);
			pr("kit EQ", loaded->eq);
			pr("kit dynamix", loaded->dynamix);
			info("trig groups:"); for(auto x : loaded->trigGroup) info(" %u", x); info("\n");
			info("mute groups:"); for(auto x : loaded->muteGroup) info(" %u", x); info("\n");
			info("kit after assign: models");
			for(int t = 0; t < 16; ++t) info(" %08x", loaded->models[t]);
			info("\n");
		}
		if(!loaded)
		{
			r.error = "no kit dump after assigning machine";
			return r;
		}
		const uint32_t model = loaded->models[track];
		if((model & 0xff) != mi->id)
		{
			char buf[160];
			std::snprintf(buf, sizeof(buf), "firmware did not accept machine %s (id %u): kit reports model 0x%08x",
				mi->name.c_str(), mi->id, model);
			r.error = buf;
			return r;
		}
		for(int p = 0; p < 8; ++p)
		{
			r.machineDefaults[p] = loaded->params[track][p];
			if(r.machineDefaults[p] != mi->tableDefaults[p])
				info("note: %s P%d loaded as %u, firmware table says %u\n", mi->name.c_str(), p + 1,
					r.machineDefaults[p], mi->tableDefaults[p]);
		}
		r.kitLevelBefore = loaded->levels[track];

		for(const auto& b : _job.rawSysex)
		{
			_md.send(b);
			_md.flushMidi(2048);
		}
		// 3) Machine params: explicit value or what the machine loaded with.
		for(int p = 0; p < 8; ++p)
		{
			r.machineUsed[p] = static_cast<uint8_t>(_job.p[p] >= 0 ? _job.p[p] : r.machineDefaults[p]);
			_md.setParam(track, p, r.machineUsed[p]);
		}
		// 4) Track params: neutral unless overridden.
		for(size_t i = 0; i < g_trackParams.size(); ++i)
		{
			const auto& t = g_trackParams[i];
			const auto it = _job.track.find(t.index);
			r.trackUsed[i] = static_cast<uint8_t>(it != _job.track.end() ? it->second : t.neutral);
			_md.setParam(track, t.index, r.trackUsed[i]);
		}
		_md.flushMidi(4096);

		// 5) Verify through a second kit dump that the firmware holds exactly these values.
		if(_job.verify)
		{
			const auto k = _md.dumpKit();
			if(!k)
			{
				r.error = "no kit dump for verification";
				return r;
			}
			for(int p = 0; p < 8; ++p)
				if(k->params[track][p] != r.machineUsed[p])
				{
					r.error = "machine param P" + std::to_string(p + 1) + " readback " +
						std::to_string(k->params[track][p]) + " != " + std::to_string(r.machineUsed[p]);
					return r;
				}
			for(size_t i = 0; i < g_trackParams.size(); ++i)
			{
				const int idx = g_trackParams[i].index;
				const uint8_t got = idx == 24 ? k->levels[track] : k->params[track][idx];
				if(got != r.trackUsed[i])
				{
					r.error = std::string("track param ") + g_trackParams[i].option + " readback " +
						std::to_string(got) + " != " + std::to_string(r.trackUsed[i]);
					return r;
				}
			}
			if((k->models[track] & 0xff) != mi->id)
			{
				r.error = "machine changed unexpectedly";
				return r;
			}
		}
		_md.run(2048);

		// 6) Capture: preroll, note on (handed to the emulated MIDI UART), hit.
		const uint32_t total = static_cast<uint32_t>(std::llround(_job.len * md::g_samplerate));
		const uint32_t pre = std::min(_job.preroll, total);
		std::vector<float> L, R;
		L.reserve(total);
		R.reserve(total);
		_md.resetOtherPeak();
		_md.run(pre, &L, &R);
		_md.noteOn(static_cast<uint8_t>(std::max(1, _job.vel)), _job.note);
		_md.run(total - pre, &L, &R);
		r.triggerSample = pre;
		for(uint32_t i = 0; i < pre; ++i)
			r.prerollPeak = std::max({r.prerollPeak, std::abs(L[i]), std::abs(R[i])});
		if(r.prerollPeak > 1e-6f)
			info("warning: %s: non-silent preroll (peak %.3g)\n", mi->name.c_str(), r.prerollPeak);

		for(size_t i = 0; i < L.size(); ++i)
		{
			const float a = std::max(std::abs(L[i]), std::abs(R[i]));
			if(r.onsetSample < 0 && a > 1e-4f)
				r.onsetSample = static_cast<int64_t>(i);
			r.peak = std::max(r.peak, a);
			r.rms += L[i] * L[i] + R[i] * R[i];
			if(L[i] != R[i])
				r.stereoIdentical = false;
		}
		r.rms = std::sqrt(r.rms / std::max<size_t>(1, 2 * L.size()));
		for(size_t i = L.size() > 4410 ? L.size() - 4410 : 0; i < L.size(); ++i)
			r.tailPeak = std::max({r.tailPeak, std::abs(L[i]), std::abs(R[i])});

		// 7) Write.
		std::vector<std::vector<float>> ch;
		if(_job.mono)
		{
			std::vector<float> m(L.size());
			for(size_t i = 0; i < L.size(); ++i)
				m[i] = 0.5f * (L[i] + R[i]);
			ch.push_back(std::move(m));
		}
		else
		{
			ch.push_back(L);
			ch.push_back(R);
		}
		if(_job.sr != md::g_samplerate)
		{
			const double f = double(_job.sr) / md::g_samplerate;
			for(auto& c : ch)
				c = resampleChannel(c, f);
			r.triggerSample = static_cast<uint32_t>(std::llround(r.triggerSample * f));
			if(r.onsetSample >= 0)
				r.onsetSample = std::llround(r.onsetSample * f);
		}
		if(!writeWavFloat(_job.out, ch, _job.sr))
		{
			r.error = "could not write " + _job.out;
			return r;
		}
		r.audioSeconds = _job.len + 0; // captured audio
		r.wallSeconds = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
		r.ok = true;
		return r;
	}

	std::string jsonEscape(const std::string& _s)
	{
		std::string o;
		for(char c : _s)
		{
			if(c == '"' || c == '\\')
				o.push_back('\\');
			o.push_back(c);
		}
		return o;
	}

	std::string resultJson(const Job& _job, const MachineInfo* _mi, const RenderResult& _r)
	{
		std::ostringstream o;
		o << "{\"machine\":\"" << (_mi ? _mi->name : _job.machine) << "\"";
		if(_mi)
			o << ",\"id\":" << int(_mi->id);
		o << ",\"ok\":" << (_r.ok ? "true" : "false");
		if(!_r.ok)
		{
			o << ",\"error\":\"" << jsonEscape(_r.error) << "\"}";
			return o.str();
		}
		o << ",\"file\":\"" << jsonEscape(_job.out) << "\"";
		o << ",\"sr\":" << _job.sr << ",\"channels\":" << (_job.mono ? 1 : 2);
		o << ",\"vel\":" << _job.vel;
		o << ",\"machine_defaults\":[";
		for(int p = 0; p < 8; ++p) o << (p ? "," : "") << int(_r.machineDefaults[p]);
		o << "],\"machine_params\":[";
		for(int p = 0; p < 8; ++p) o << (p ? "," : "") << int(_r.machineUsed[p]);
		o << "],\"track_params\":{";
		for(size_t i = 0; i < g_trackParams.size(); ++i)
			o << (i ? "," : "") << "\"" << g_trackParams[i].option << "\":" << int(_r.trackUsed[i]);
		o << "},\"trigger_sample\":" << _r.triggerSample << ",\"onset_sample\":" << _r.onsetSample;
		o << ",\"peak\":" << _r.peak << ",\"rms\":" << _r.rms << ",\"tail_peak_last_100ms\":" << _r.tailPeak;
		o << ",\"preroll_peak\":" << _r.prerollPeak;
		o << ",\"clipped\":" << (_r.peak >= 0.9999f ? "true" : "false");
		o << ",\"stereo_identical\":" << (_r.stereoIdentical ? "true" : "false");
		o << ",\"wall_s\":" << _r.wallSeconds << "}";
		return o.str();
	}

	void printList(Machinedrum& _md, const bool _json)
	{
		const auto& ms = _md.machines();
		const auto& tn = _md.trackParamNames();
		const auto& td = _md.newKitTrackDefaults();
		if(_json)
		{
			std::fprintf(g_out, "{\"machines\":[");
			for(size_t i = 0; i < ms.size(); ++i)
			{
				const auto& m = ms[i];
				std::fprintf(g_out, "%s{\"id\":%u,\"name\":\"%s\",\"params\":[", i ? "," : "", m.id, m.name.c_str());
				for(int p = 0; p < 8; ++p)
					std::fprintf(g_out, "%s\"%s\"", p ? "," : "", m.params[p].c_str());
				std::fprintf(g_out, "],\"table_defaults\":[");
				for(int p = 0; p < 8; ++p)
					std::fprintf(g_out, "%s%u", p ? "," : "", m.tableDefaults[p]);
				std::fprintf(g_out, "]}");
			}
			std::fprintf(g_out, "],\"track_params\":[\"P1\",\"P2\",\"P3\",\"P4\",\"P5\",\"P6\",\"P7\",\"P8\"");
			for(const auto& n : tn)
				std::fprintf(g_out, ",\"%s\"", n.c_str());
			std::fprintf(g_out, "],\"new_kit_track_defaults\":[");
			for(size_t i = 0; i < td.size(); ++i)
				std::fprintf(g_out, "%s%u", i ? "," : "", td[i]);
			std::fprintf(g_out, "],\"neutral\":{");
			for(size_t i = 0; i < g_trackParams.size(); ++i)
				std::fprintf(g_out, "%s\"%s\":%d", i ? "," : "", g_trackParams[i].option, g_trackParams[i].neutral);
			std::fprintf(g_out, "}}\n");
			return;
		}
		std::fprintf(g_out, "Machines available on this OS (from the firmware's own machine table):\n");
		std::fprintf(g_out, "  id  name     (UW-only ids >= 128)\n");
		for(const auto& m : ms)
		{
			std::fprintf(g_out, "  %3u %-7s", m.id, m.name.c_str());
			bool any = false;
			for(const auto& n : m.params)
				any |= !n.empty();
			if(any || m.raw.substr(0, 3) == "GND")
			{
				std::fprintf(g_out, "  ");
				for(int p = 0; p < 8; ++p)
					std::fprintf(g_out, " P%d=%-4s(%3u)", p + 1, m.params[p].empty() ? "-" : m.params[p].c_str(),
						m.tableDefaults[p]);
			}
			std::fprintf(g_out, "\n");
		}
		std::fprintf(g_out, "  (numbers in brackets: firmware table default values)\n\n");
		std::fprintf(g_out, "24 track parameters, in kit/CC order:\n");
		for(int i = 0; i < 8; ++i)
			std::fprintf(g_out, "  %2d P%d  (machine parameter %d)\n", i + 1, i + 1, i + 1);
		for(size_t i = 0; i < tn.size(); ++i)
			std::fprintf(g_out, "  %2zu %-5s firmware NEW KIT default %u\n", i + 9, tn[i].c_str(),
				i < td.size() ? td[i] : 0);
		std::fprintf(g_out, "  (plus per-track LEVEL, CC 8..11; not part of the 24)\n\n");
		std::fprintf(g_out, "Neutral track settings used by md_oracle unless overridden:\n");
		for(const auto& t : g_trackParams)
			std::fprintf(g_out, "  --%-4s %3d  %s\n", t.option, t.neutral, t.why);
	}

	// Firmware-derived MIDI facts: keymap, routing, CC map (verified by kit readback and,
	// for mute, by audio).
	void printInfo(Machinedrum& _md)
	{
		const uint8_t ch = _md.baseChannel();
		std::fprintf(g_out, "MIDI base channel: %u (global dump)\n", ch + 1);
		std::fprintf(g_out, "Note -> track keymap (global dump, 128 entries; 127/other = unassigned):\n");
		const auto& km = _md.keymap();
		for(int t = 0; t < 16; ++t)
		{
			std::fprintf(g_out, "  track %2d:", t + 1);
			for(size_t n = 0; n < km.size(); ++n)
				if(km[n] == t)
					std::fprintf(g_out, " %zu", n);
			std::fprintf(g_out, "\n");
		}
		std::fprintf(g_out, "  raw keymap:");
		for(size_t n = 0; n < km.size(); ++n)
			std::fprintf(g_out, "%s%u", n % 16 ? " " : "\n    ", km[n]);
		std::fprintf(g_out, "\nDrum routing (global dump, per track; 6 = main):");
		for(int t = 0; t < 16; ++t)
			std::fprintf(g_out, " %u", _md.routing(t));
		std::fprintf(g_out, "\n\nCC map (md::automation; channel = base + track/4):\n");
		for(int t = 0; t < 16; ++t)
		{
			md::automation::ParameterChange c{0, static_cast<uint8_t>(t), 0, 0};
			const auto p1 = md::automation::encodeParameterChange(md::MachineModel::Machinedrum, c, ch);
			c.page = md::automation::machinedrum::Level;
			const auto lv = md::automation::encodeParameterChange(md::MachineModel::Machinedrum, c, ch);
			c.page = md::automation::machinedrum::Mute;
			const auto mu = md::automation::encodeParameterChange(md::MachineModel::Machinedrum, c, ch);
			std::fprintf(g_out, "  track %2d: MIDI ch %2u  P1..P8=CC%u-%u  AMD..SRR=CC%u-%u  DIST..LFOM=CC%u-%u  LEVEL=CC%u  MUTE=CC%u\n",
				t + 1, ((*p1)[0] & 15) + 1, (*p1)[1], (*p1)[1] + 7, (*p1)[1] + 8, (*p1)[1] + 15,
				(*p1)[1] + 16, (*p1)[1] + 23, (*lv)[1], (*mu)[1]);
		}

		// Verify the map against the firmware: write distinct values over CC on several
		// tracks and read the kit back.
		const std::array<uint8_t, 5> tracks{0, 3, 4, 10, 15};
		const std::array<int, 6> idx{0, 7, 8, 15, 23, 24};
		int ok = 0, bad = 0;
		for(auto t : tracks)
			for(auto i : idx)
				_md.setParam(t, i, static_cast<uint8_t>((t * 7 + i * 3 + 5) & 0x7f));
		_md.flushMidi(4096);
		if(const auto k = _md.dumpKit())
		{
			for(auto t : tracks)
				for(auto i : idx)
				{
					const uint8_t want = static_cast<uint8_t>((t * 7 + i * 3 + 5) & 0x7f);
					const uint8_t got = i == 24 ? k->levels[t] : k->params[t][i];
					(got == want ? ok : bad)++;
					if(got != want)
						std::fprintf(g_out, "  MISMATCH track %d idx %d: %u != %u\n", t + 1, i, got, want);
				}
		}
		std::fprintf(g_out, "CC map firmware readback (tracks 1,4,5,11,16 x P1,P8,AMD,SRR,LFOM,LEVEL): %d ok, %d mismatch\n",
			ok, bad);

		// Mute is not stored in the kit; verify by audio on track 1.
		auto hit = [&](bool _mute)
		{
			_md.chokeTrack(0);
			_md.assignMachine(0, 16);
			_md.setParam(0, 17, 127);
			_md.send(static_cast<uint8_t>(0xb0 | ch), 12, _mute ? 127 : 0);
			_md.flushMidi(1024);
			std::vector<float> l, r;
			_md.noteOn(127);
			_md.run(8192, &l, &r);
			float pk = 0;
			for(size_t i = 0; i < l.size(); ++i)
				pk = std::max({pk, std::abs(l[i]), std::abs(r[i])});
			return pk;
		};
		const float muted = hit(true), unmuted = hit(false);
		std::fprintf(g_out, "MUTE CC12 on ch %u, track 1 TRX-BD hit: muted peak %.3g, unmuted peak %.3g\n",
			ch + 1, muted, unmuted);
	}

	void usage()
	{
		std::fprintf(stderr,
			"usage:\n"
			"  md_oracle --rom ROM --list [--json]\n"
			"  md_oracle --rom ROM --machine NAME [--p1..--p8 V] [track params] [--vel V]\n"
			"            [--len SEC] [--out FILE.wav] [--sr HZ] [--mono] [--preroll N]\n"
			"  md_oracle --rom ROM --batch FILE   (one render per line, same options; JSON per line on stdout)\n"
			"track params (0..127): --amd --amf --eqf --eqg --flf --flw --flq --srr --dst --vol --pan\n"
			"                       --del --rev --lfs --lfd --lfm --lev\n"
			"other: --cache FILE (UW factory flash cache), --verbose, --no-verify\n");
	}
}

int main(int argc, char** argv)
{
	// The emulator logs heavily to stdout; keep stdout for our own output only.
	{
		const int real = dup(1);
		const int devnull = open("/dev/null", O_WRONLY);
		dup2(devnull, 1);
		close(devnull);
		g_out = fdopen(real, "w");
	}

	std::vector<std::string> a(argv, argv + argc);
	std::string rom, cache, batch;
	bool list = false, json = false, infoMode = false, dumpKits = false;
	std::vector<std::string> jobArgs{"md_oracle"};
	for(size_t i = 1; i < a.size(); ++i)
	{
		if(a[i] == "--rom" && i + 1 < a.size()) rom = a[++i];
		else if(a[i] == "--cache" && i + 1 < a.size()) cache = a[++i];
		else if(a[i] == "--batch" && i + 1 < a.size()) batch = a[++i];
		else if(a[i] == "--list") list = true;
		else if(a[i] == "--info") infoMode = true;
		else if(a[i] == "--dump-kits") dumpKits = true;
		else if(a[i] == "--json") json = true;
		else if(a[i] == "--verbose") g_verbose = true;
		else if(a[i] == "--help" || a[i] == "-h") { usage(); return 0; }
		else jobArgs.push_back(a[i]);
	}
	if(rom.empty())
	{
		usage();
		return 2;
	}
	if(cache.empty())
	{
		if(const char* env = std::getenv("MD_ORACLE_CACHE"))
			cache = env;
		else
		{
			char exe[4096] = {};
			const auto n = readlink("/proc/self/exe", exe, sizeof(exe) - 1);
			std::string dir = n > 0 ? std::string(exe, n) : std::string("./md_oracle");
			dir = dir.substr(0, dir.find_last_of('/') + 1);
			cache = dir + "md-uw-1.63-factory.cache";
		}
	}

	Job single;
	if(!list && !infoMode && !dumpKits && batch.empty())
	{
		parseJobArgs(single, jobArgs, 1);
		if(single.machine.empty())
		{
			usage();
			return 2;
		}
	}

	const auto bootT0 = std::chrono::steady_clock::now();
	Machinedrum mdm(rom, cache);
	const double bootWall = std::chrono::duration<double>(std::chrono::steady_clock::now() - bootT0).count();
	if(g_verbose)
		info("boot wall time %.2f s\n", bootWall);

	if(infoMode)
	{
		printInfo(mdm);
		std::fflush(g_out);
		return 0;
	}
	if(dumpKits)
	{
		// one line per stored kit: slot, then the whole SysEx message in hex
		for(uint8_t k = 0; k < 64; ++k)
		{
			const auto ev = mdm.rawKit(k);
			std::fprintf(g_out, "%u ", k);
			if(ev)
				for(auto b : ev->sysex)
					std::fprintf(g_out, "%02x", b);
			std::fprintf(g_out, "\n");
		}
		std::fflush(g_out);
		return 0;
	}
	if(list)
	{
		printList(mdm, json);
		std::fflush(g_out);
		return 0;
	}

	auto report = [&](const Job& _job, const RenderResult& _r)
	{
		const MachineInfo* mi = mdm.find(_job.machine);
		if(!_r.ok)
		{
			info("md_oracle: %s: FAILED: %s\n", _job.machine.c_str(), _r.error.c_str());
			return;
		}
		info("%s -> %s  trigger_sample=%u onset_sample=%lld peak=%.4f (%.1f dBFS) %s, %.2fs audio in %.2fs wall (%.2fx realtime)\n",
			mi->name.c_str(), _job.out.c_str(), _r.triggerSample, static_cast<long long>(_r.onsetSample), _r.peak,
			20 * std::log10(std::max(_r.peak, 1e-9f)), _r.stereoIdentical ? "L==R" : "L!=R", _job.len, _r.wallSeconds,
			_job.len / _r.wallSeconds);
	};

	if(!batch.empty())
	{
		std::ifstream in(batch);
		if(!in)
			die("cannot read batch file " + batch);
		std::string line;
		int failures = 0;
		while(std::getline(in, line))
		{
			if(line.empty() || line[0] == '#')
				continue;
			std::istringstream ss(line);
			std::vector<std::string> toks{"md_oracle"};
			for(std::string t; ss >> t;)
				toks.push_back(t);
			Job job;
			parseJobArgs(job, toks, 1);
			const auto r = render(mdm, job);
			report(job, r);
			std::fprintf(g_out, "%s\n", resultJson(job, mdm.find(job.machine), r).c_str());
			std::fflush(g_out);
			failures += r.ok ? 0 : 1;
		}
		return failures ? 1 : 0;
	}

	// Single render: print the settings actually used.
	const auto r = render(mdm, single);
	if(r.ok)
	{
		const MachineInfo* mi = mdm.find(single.machine);
		info("machine %s (id %u), track 1, MIDI base channel %u, trig note %u, velocity %d\n",
			mi->name.c_str(), mi->id, mdm.baseChannel() + 1, mdm.trigNote(), single.vel);
		info("machine params:");
		for(int p = 0; p < 8; ++p)
			info(" %s=%u%s", mi->params[p].empty() ? ("P" + std::to_string(p + 1)).c_str() : mi->params[p].c_str(),
				r.machineUsed[p], single.p[p] < 0 ? "" : "*");
		info("   (* = overridden; others = firmware load default)\n");
		info("track params:");
		for(size_t i = 0; i < g_trackParams.size(); ++i)
			info(" %s=%u", g_trackParams[i].option, r.trackUsed[i]);
		info("\n");
	}
	report(single, r);
	if(g_verbose)
		info("peak on outputs C..F during capture: %.5f\n", mdm.otherOutputsPeak());
	if(json)
		std::fprintf(g_out, "%s\n", resultJson(single, mdm.find(single.machine), r).c_str());
	std::fflush(g_out);
	return r.ok ? 0 : 1;
}
