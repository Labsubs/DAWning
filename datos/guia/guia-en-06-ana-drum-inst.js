  'ana-que-son': { t: 'What an analyser is', busca: 'analyser analyzer analysers family blue category measure oscilloscope vectorscope spectrum loudness lufs oscope vscope spektra loudix',
    h: `<p>An <b>analyser</b> does not touch the signal: it lets it through untouched and what it does is <b>show</b> it. They go in the audio chain like the effects —on a track, a channel, a return or the master, wherever you need to look—, but they have their own group in the browser and their own colour, <b style="color:var(--fam-ana)">blue</b>: in the browser, on the chain slot, on the mixer strip and on the panel.</p>
   <h3>The four</h3>
   <ul>
     <li><b>LoudIX</b> — a loudness meter: momentary, short-term and integrated in LUFS, with the LRA range, the true peak and a target per platform.</li>
     <li><b>OSCope</b> — an oscilloscope: the waveform over time, with a trigger, or one channel against the other in XY.</li>
     <li><b>Spektra</b> — a spectrum analyser with eight views: curve, octaves, thirds, notes, FFT, segments, waterfall and sonogram.</li>
     <li><b>VScope</b> — a vectorscope: the left channel against the right one rotated 45°, with the correlation meter below. It tells you whether a mix survives being summed to mono.</li>
   </ul>
   <div class="gnota">Since they make no sound, where they sit in the chain makes no difference to what you hear; what changes is what they measure. After an equaliser they show what comes out of it; before it, what goes in.</div>
   <div class="gnota">In a project, each analyser is saved by its internal key —<code>rta</code> for Spektra, <code>gonio</code> for VScope—, not by its name.</div>` },

  'drum-que-son': { t: 'What drum machines are', busca: 'drum machines drums percussion drum machine pads family green category basicbeat drammar fmdrums lxrdrums peakdrums spsdrums',
    h: `<p><b>Drum machines</b> are the instruments that generate <b>percussion</b>. They are instruments like the synths —they sit at the head of a MIDI track, there is one per track and everything «What an instrument is» says applies to them—, but they are played differently, which is why the browser puts them in their own group and they carry their own colour, <b style="color:var(--fam-drum)">green</b>: in the browser, on the chain slot, on the mixer strip and on the panel.</p>
   <h3>One note, one hit</h3>
   <p>On a synth the note says what <b>pitch</b> it sounds at. On a drum machine it says <b>what</b> sounds: each note triggers a different sound —a kick, a snare, a hi-hat—, and releasing the key does nothing, because the hit lasts as long as it lasts. That is why <b>GridBeats</b> reads them by name: its rows offer not notes but the sounds of whatever kit the track holds.</p>
   <h3>The six</h3>
   <ul>
     <li><b>BasicBeat</b> — the good old synthesized drum machine: twelve sounds by pitch class and three kits, BASIC, TR-808 and TR-909.</li>
     <li><b>Drammar</b> — a forty-seven-pad drum sampler, on the General MIDI map, with its internal kit and a sample of your own on any pad you like.</li>
     <li><b>FMDrums</b> — eight FM parts with six fixed-topology machines on the oscillator of Peaks' FM Drum, four macros and a filter per pad.</li>
     <li><b>LXRDrums</b> — the sound engine of the Erica Synths LXR-02, compiled from its code: six voices on seven pads, with its effect.</li>
     <li><b>PeakDrums</b> — twelve pads with BouncingGrooves' thirteen percussion models: the Peaks ones and the BasicBeat ones.</li>
     <li><b>SPSDrums</b> — sixteen pads with the Elektron Machinedrum's machines and the box's track section on each one.</li>
   </ul>
   <p>The five pad ones —Drammar, FMDrums, LXRDrums, PeakDrums and SPSDrums— are played with euclidean rhythms, with an empty track and no clips, by putting an <b>EuclidBeats</b> on the track’s MIDI chain. Their pads <b>light up</b> on the panel when they sound, brighter the harder the hit.</p>
   <h3>A pad on its own track</h3>
   <p>Any sound from the six —Drammar's kick, FMDrums' snare, a BasicBeat slot— can go out through a separate audio track, a <b>Drum Aux</b>, to carry its own effects, fader and sends, and to be recorded to audio. On the drum machine's panel, the pad that goes out through one carries a stripe in that track's colour and the <b>AUX</b> mark; BasicBeat, which has no grid, says so in its OUTPUT section. It is described under <b>Drum Aux</b>.</p>` },

  'inst-granulizer': { t: 'Granulizer', busca: 'granulizer granular grains cloud spheres balls table billiards collisions doppler bounce drift constellation spread head texture ambient',
    h: `<p><b>Granulizer</b> is four granular voices rolling across a square table. Each <b>sphere</b> carries its own sample and reads it in grains; the four travel in straight lines, bounce off the cushions and collide with one another. The listener is at the centre of the table: a sphere's horizontal position is its <b>pan</b>, its vertical position its <b>brightness</b> —open at the top, dark at the bottom—, the distance from the centre <b>attenuates</b> it, and the speed at which it moves towards or away from the centre shifts its pitch, like the <b>Doppler effect</b>.</p>
   <p>It plays <b>whenever DAWning is running</b>: no notes are needed, and the track's notes do nothing. It goes on a MIDI track like any instrument, and its chain, fader and sends are the track's.</p>
   <h3>The table</h3>
   <p><b>SPHERES</b> holds the table with the four spheres, each with its letter and colour; the selected one has a ring. Spheres with a sample are drawn solid; the rest grey with a dashed outline. While they play, grains appear as sparks at the place in the stereo field where they land: a solid dot for a grain reading <b>ahead</b> of the head and a ring for one reading <b>behind</b>. The arc beside a sphere shows whether the Doppler raises its pitch (above) or lowers it (below).</p>
   <p>Clicking a sphere —or its <b>A</b>, <b>B</b>, <b>C</b> or <b>D</b> button— selects it, and the other sections show its controls. <b>With the transport stopped</b>, dragging a sphere places it: that is where it will start every time DAWning starts, and it is saved with the project. <b>While playing</b>, dragging it carries it and, on release, throws it in the direction of the gesture.</p>
   <p>Each button carries its sphere's colour. The fifth, <b>A–D</b>, selects <b>all four at once</b>: the panel shows sphere A's controls and whatever is touched —a control, a switch, the envelope, the constellation or a sample being loaded— goes to all four, in a single undo step. It sets the same value on all four rather than adding: if they differed, that control makes them equal. With A–D, dragging a sphere places it without leaving the four; clicking it selects it alone. Automation recorded this way is sphere A's.</p>
   <div class="gnota">Every time DAWning starts, the table goes back to its place: the spheres start from their positions with the same speeds and the same randomness. That is why what is exported is what you hear when pressing play from the same point. Throwing a sphere with the pointer is a live gesture: it is not saved and does not reach the export.</div>
   <h3>Each sphere</h3>
   <p><b>SAMPLE</b>: <b>Load…</b> opens the sample menu —the browser's audio and <b>From disk…</b>— and an audio file can also be dropped on the section; <b>×</b> removes it. The waveform shows the <b>region</b> being travelled, between <b>Start</b> and <b>End</b>, and the head. <b>PLAYS</b> / <b>MUTED</b> silences the sphere without stopping it.</p>
   <p><b>GRAIN</b>: the <b>envelope</b> of each grain —Gauss, Hann, Triangle, Percussive, Swell or Tukey—, its <b>size</b>, from 5 ms to 1 s, and the <b>density</b>, from 0.5 to 240 grains per second on a logarithmic travel. Below 30 ms the material loses its identity and becomes texture; above 200 ms the source is recognisable. As the cloud thickens the level is compensated, because grains add up out of phase. <b>Level</b> is the sphere's.</p>
   <p><b>HEAD</b>: <b>Speed</b> is the speed at which the head travels the region: at 100 % the sample's own, at 0 % it stands still —the cloud freezes an instant— and negative goes backwards. At the end of the region it goes back to the start.</p>
   <p><b>TRANSPOSE</b>: semitones and cents for every grain of the sphere. Changing the pitch does not change the time: that is what Speed does.</p>
   <p><b>SPREAD</b> is what turns a sphere into a chord. <b>Amount</b> decides how many grains leave the root for another degree of the <b>constellation</b> —Unison (detuned only), Octaves, Fifths, Fourths, Minor triad, Major triad, Phrygian, Harmonic series, Pentatonic or microtonal Cluster—; each degree plays at its interval, takes its own place in the stereo field and reads from a different point, ahead of or behind the head, and grains move earlier or later around their slot. At 0 % they all land on the root, at the sphere's pan. <b>Range</b> distributes those degrees over octaves, biased upwards so as not to muddy the low end. <b>Width</b> is a mid/side matrix: 0 % is mono, 100 % as it is and above that it opens up, with the lows kept in the centre.</p>
   <h3>Space and output</h3>
   <p><b>SPACE</b> belongs to the whole table: the <b>Table speed</b> they roll at (at 0 they stand still), the <b>Doppler</b>, the <b>Bounce</b> —how much energy they keep when they collide: at 1.00 they never stop— and the <b>Drift</b>, random nudges that bend their paths. <b>FREE</b> / <b>FIXED</b> belongs to the selected sphere: fixed, it does not roll and the others bounce off it as off a wall. <b>OUTPUT</b> holds the instrument's volume.</p>
   <div class="gnota">It is DAWning's version of the Labsubs Granulizer app, without its effects: no modulation on approach, no limiter and no recorder, which here are the chain and the export. With no sample a sphere rolls but makes no sound. Each sphere takes up to 96 grains at once: with long grains and high density, the ones that do not fit are skipped. With the four spheres playing at their factory settings it costs around 1.5 % of a core; with long, dense grains, several times that.</div>`,
    notas: grNotas('en') },
  'inst-chompler': { t: 'Chompler', busca: 'chompler chompi tape sampler sample tape jammi cubbi slots kit wand reverb delay ping-pong warble lofi dj filter speed reverse looper loop dub record varispeed bar',
    h: `<p><b>Chompler</b> is the sampler of the CHOMPI's <b>TAPE</b> firmware, with the same code: seven voices that read a sample at a variable speed, an attack and decay envelope, and behind them the device's effects chain with its <b>WAND</b> and its <b>LOOPER</b>. With no sample it plays the device's factory one: two triangles on C4, one slightly detuned, dying away slowly.</p>
   <h3>JAMMI and CUBBI</h3>
   <p>In <b>JAMMI</b> there is one sample and the keyboard transposes it like a tape running faster or slower: <b>C4</b> plays at its own pitch and each semitone changes the speed —and the length with it—. In <b>CUBBI</b> the fifteen <b>white keys from C3 to C5</b> are fifteen <b>slots</b>, each with its own sample and controls, untransposed: it is a kit.</p>
   <p>In CUBBI the slots show up as <b>pads</b> in SAMPLE: a click picks the one the controls show and plays it, and dropping audio on it loads it. Slot <b>15</b> —C5— holds the factory sample; the others, empty, stay silent. <b>AuralBeats</b> and <b>GridBeats</b> see the fifteen slots with the names of their samples.</p>
   <p>A sample is loaded by <b>dropping audio</b> —from the browser, the arrangement or a file— on the section, or with <b>Load…</b>, which opens a menu with the browser's audio and, at the end, <b>From disk…</b>; <b>×</b> removes it.</p>
   <h3>The voice</h3>
   <p><b>PITCH</b> is the reading speed, from 2× on the right to 2× backwards on the left, with a stop in the middle: three quarters of the way —the factory position— reads at its own speed, and below the middle it reads <b>backwards</b>. <b>START</b> and <b>END</b> trim the stretch that plays; if it would be shorter than about 85 ms, it is stretched. With <b>LOOP</b> the voice goes round inside the stretch while the note is held, with a short fade on each side of the jump; with <b>ONE SHOT</b> it goes quiet at the end.</p>
   <p>The envelope is the device's: <b>ATTACK</b> runs from 0.2 to 20 seconds and <b>DECAY</b> is how long it takes to die away once released, from 0.04 to 4 seconds. With <b>SUSTAIN</b> the note plays while the key is held; with <b>TRIGGER</b> the envelope rises and falls on its own, as if the key were released at the top. <b>GAIN</b> runs from −40 to +6 dB and <b>PAN</b> places it between the two sides.</p>
   <div class="gnota">Seven voices, with the device's voice stealing: a key that is already playing retriggers in its own voice, fading out what was there; otherwise a free voice comes in, and if there is none, the oldest. Note velocity scales the level.</div>
   <h3>The WAND and the effects</h3>
   <p>Behind the voices comes the device's chain, in its order: <b>FILTER</b> —one control: below the middle a lowpass closes, above it a highpass opens; in the middle, OFF—, with its <b>RESONANCE</b>; <b>LO-FI</b>, a saturation that keeps the level in check as it rises; <b>WARBLE</b>, the wobble of a tape that now and then shifts; a 16-bit <b>ping-pong delay</b>; and the <b>reverb</b> from Rings, by Mutable Instruments.</p>
   <p><b>WAND</b> moves the reverb and the delay feedback at once, which is what the device's fourth control does: from dry to a cloud. <b>TIME</b> is the delay time, from 9 ms to 2 seconds, and also how long the reverb is. With <b>SPLIT</b> the control is cut in two: left of the middle, delay only; right of it, reverb only.</p>
   <p><b>COMPRESSION</b> is the device's final compressor: it raises the input gain and lowers the threshold together, and everything tightens with it. <b>VOLUME</b> is the output level.</p>
   <div class="gnota">The delay and the reverb keep their tails even when no note is playing. After two seconds of complete silence the instrument stops computing until the next note.</div>
   <h3>The LOOPER</h3>
   <p>Behind the voices comes the device's looper: a 16-bit tape that records what plays, repeats it and dubs over it. Here it runs <b>on the bar</b>: <b>STATE</b> —<b>STOP</b>, <b>PLAY</b>, <b>DUB</b> and <b>REC</b>, the section's four buttons— changes at the next barline and can be automated like any control; a take lasts the bars set in <b>LENGTH</b>: 1, 2, 4 or 8. Under the buttons you can read what the looper is doing and which bar of the loop it is on.</p>
   <p><b>REC</b> starts a new take at the barline, erasing whatever was there, and plays it when it is done. <b>DUB</b> adds what plays on top of the loop; with an empty looper it starts a take, and once it is done it keeps dubbing. <b>PLAY</b> repeats the loop. <b>STOP</b> silences it the way a tape stops, losing speed; when it plays again, the loop starts from its beginning at the barline. If STATE leaves REC before the take is over, the loop keeps the bars that were recorded.</p>
   <p>At the tape's own speed, the loop starts again at its barline on every pass, even if a bar is not an exact number of samples. If the tempo or the time signature change later, it runs on its own, like a tape.</p>
   <p><b>VARISPEED</b> is the tape speed, from 2× to 2× backwards with a stop in the middle: three quarters of the way it plays at its own speed, and crossing the middle the tape brakes and turns round. When dubbing, what comes in is written at the speed the tape is going. <b>DUB</b> level is how much of the loop is kept on each pass that is dubbed: at 100 % nothing is lost, and below that the old material fades away. <b>ORDER</b> puts the effects before the looper —the loop records the WAND and the filter— or after it —it records the dry voices and the effects go over it—; the change is faded so it does not thump.</p>
   <div class="gnota">The looper lives with the transport: pressing play starts it empty and stopping empties it, so what is exported is what is heard. A STATE change that arrives up to 150 ms after a barline —a click a hair late— counts for that barline, with what played since it.</div>`,
    notas: chmpNotas(true) },

  'inst-que-son': { t: 'What an instrument is', busca: 'instrument midi track head chain replace polyphony voices what is',
    h: `<p>An <b>instrument</b> turns notes into sound. It sits at the <b>head</b> of a MIDI track's chain and there is only <b>one</b>: it is where everything that track sounds comes from, and the audio effects that follow treat whatever it made.</p>
   <p>The browser splits them into two groups: the <b style="color:var(--fam-inst)">Synths</b>, in orange, and the <b style="color:var(--fam-drum)">Drum machines</b>, in green —the ones that generate percussion: BasicBeat, Drammar, FMDrums, LXRDrums, PeakDrums and SPSDrums—, which have their own section in this guide. It is a difference in how they are played, not in what they are: everything this article says applies to both.</p>
   <h3>Only on MIDI tracks</h3>
   <p>An <b>audio track</b> —and a <b>Drum Aux</b>, which is one too— carries no instrument: at the head of its chain is the <b>flux</b> engine, which is what plays its clips. Nor does a <b>return</b>, a <b>group</b> track or the <b>master</b>, because no notes reach them. Which is why an instrument dragged onto any of those is neither highlighted nor accepted: the gesture carries on instead of getting lost.</p>
   <p>A MIDI track <b>without</b> an instrument makes no sound, and says so: its chain shows a gap labelled <b>No instrument</b>. It can, though, play an <b>external instrument</b> over MIDI, which is the other way a MIDI track can sound.</p>
   <h3>Putting one in and swapping it</h3>
   <p>You drag it from the browser onto the track, onto its mixer channel or onto the chain strip itself, or you use the <b>right button</b> on it —<b>Add instrument</b>, or <b>Change instrument</b> if there already is one—. There is no «between two» to pick there, so what gets highlighted while dragging is the whole panel: the new instrument <b>replaces</b> whatever was there, settings and all. The rest of the track stays as it was —its clips, its MIDI devices and its audio chain— which is why trying another engine on the same part costs one drag.</p>
   <h3>What reaches it</h3>
   <ul>
     <li>The <b>clips' notes</b>, already through the track's MIDI devices, each with its pitch, its velocity and its length.</li>
     <li>Whatever you play live on a <b>keyboard</b>, if the track is <b>armed</b> —or simply selected, if none is armed—.</li>
     <li>The <b>clip's continuous</b> lanes —modulation, expression, volume, pan, brightness and pitch bend—, which arrive as parameter changes scheduled at the same instant as the notes.</li>
   </ul>
   <div class="gnota"><b>Polyphony</b> is each instrument's own business and there is no common ceiling: <b>Modulor</b> hands out four voices and <b>FMDrums</b> and <b>PeakDrums</b> have one per pad, monophonic —a retrigger reuses the voice—, which is what you expect from a drum machine and not from a synthesiser.</div>
   <h3>The ones that run on their own</h3>
   <h3>Fifteen of them, all with lanes</h3>
   <p>Any control of an instrument has an <b>automation lane</b> and can be the <b>destination</b> of a modulator. And they all know how to build themselves on <b>any</b> audio context: what gets exported is the same instrument you were listening to, rendered offline, not a separate version that might sound different.</p>` },

  'inst-cvoltura': { t: 'CVoltura', busca: 'cv eurorack modular voltage control gate trigger 1v/oct v/oct pitch lfo clock reset dc coupled expert sleepers es-8 es-9 motu cv tools ableton external synth beat drums calibration',
    h: `<p><b>CVoltura</b> sends <b>control voltages</b> to a <b>Eurorack</b> system —or any synth with CV inputs— through your audio interface’s outputs. It makes no sound inside DAWning: it plays the modules outside. It goes in the <b>instrument</b> slot of a <b>MIDI</b> track, so what it plays is whatever reaches that track: its clips, the keyboard with the track armed and the sequencers in its chain.</p>
   <div class="gnota"><b>It only works with an interface whose outputs are DC coupled</b>, such as the Expert Sleepers ES-8 or ES-9 or some MOTU models. Ordinary interfaces have a capacitor on each output that lets audio through and <b>removes steady voltage</b>: a pitch would sag towards zero in a fraction of a second and a gate would turn into a click. If yours does not say so in its specifications, it is not. And mind the other direction: a CV output patched by mistake into speakers or headphones sends them DC.</div>
   <h3>Three modes</h3>
   <p>The switch at the top picks the mode, and with it the outputs there are:</p>
   <ul>
     <li><b>SYNTH</b> — to play a synth in the rack, with four outputs: <b>Pitch</b> (1 V per octave), <b>Gate</b> (high while a note is held), <b>Modulation</b> (the mod wheel, CC1, clips’ too) and <b>Pressure</b> (the keyboard’s channel pressure). It is monophonic and the last note wins; a new note while another is held drops the gate for two milliseconds so envelopes retrigger.</li>
     <li><b>BEAT</b> — eight trigger outputs with drum-kit names: <b>Kick</b>, <b>Snare</b>, <b>Clap</b>, <b>Closed hat</b>, <b>Open hat</b>, <b>Low tom</b>, <b>High tom</b> and <b>Cymbal</b>, on the General MIDI notes. They are played by whatever comes from the clips or from a sequencer such as <b>EuclidBeats</b>. While the mode is on, <b>GridBeats</b> and <b>AuralBeats</b> see the eight outputs as a drum machine’s pads, with their names.</li>
     <li><b>LFO</b> — up to eight slow oscillators, each on its own output, with its <b>shape</b> (sine, triangle, saw, square, chance —one value per cycle— and drift —smoothed chance—), free in hertz or <b>to tempo</b> in values from 8/1 to 1/32, <b>amplitude</b> and <b>shift</b> in volts and <b>phase</b>. To tempo, every cycle lands in its place in the bar, the chance one included, which comes out the same every time you play.</li>
   </ul>
   <h3>Clock and reset</h3>
   <p>All three modes have two more outputs: <b>Clock</b>, which pulses while playing —24, 4, 2 or 1 per quarter note, or one per bar, as the CLOCK switch says—, and <b>Reset</b>, one pulse at start, so the rack’s sequencer starts at the same time. Stopped, both are silent.</p>
   <h3>The outputs</h3>
   <p>Each output picks its <b>interface channel</b> in the OUTPUTS list: the button next to its name opens the channels, with what already uses each one. Outputs without a channel go nowhere. If the channel you pick is already used —by the <b>master</b>, the <b>cue</b>, a <b>track</b>’s direct output or a CV output of any CVoltura—, DAWning says so and lets you choose: <b>Reject</b>, and nothing changes, or <b>Reassign</b>, which takes it away from whoever had it. The master and the cue are not reassigned from here: they move in <b>Audio ▸ Outputs and cue…</b>. An output sharing a channel with another carries a <b>⚠</b>.</p>
   <p>The voltages leave with the same delay as the master’s audio, so a gate lands together with the hit you hear on the speakers. They do not go into the mix or the <b>export</b>: a file carries no voltages to a rack.</p>
   <h3>Calibrating</h3>
   <p><b>Range</b> is what your interface gives at full scale, in volts: 10 on an ES-8, 5 on many others; check its manual. With that, an octave is 1/Range of full scale and 1 V/oct comes out right at once. To nail it, each output has its <b>Scale</b> (±10 %) and <b>Offset</b> (±1 V): pick the output in the list and adjust them below. For Pitch, the quickest way is a tuner on the oscillator’s output: two notes an octave apart, SCALE until the octave is exact and OFFSET until the note lands. <b>Note at 0 V</b> says which note comes out at zero volts.</p>`,
    notas: {
      modo: 'SYNTH, BEAT or LFO: what it does and which outputs it has.',
      vfs: 'The volts your interface gives at full scale: 10 on an ES-8.',
      ref: 'The note that comes out at zero volts on Pitch.',
      pbr: 'How many semitones the pitch wheel moves Pitch.',
      gl: 'How long Pitch takes to go from one note to the next; at zero, it jumps.',
      gv: 'The voltage of gates, triggers, clock and reset.',
      mv: 'Modulation volts with the wheel all the way up.',
      av: 'Pressure volts at full pressure.',
      trg: 'How long a BEAT trigger and a clock pulse last, in milliseconds.',
      velv: 'FIXED: triggers at the Gate voltage; BY VELOCITY, scaled by each hit’s velocity.',
      ckr: 'How many pulses the clock gives: 24, 4, 2 or 1 per quarter note, or one per bar.',
      nlfo: 'How many LFOs there are, and how many outputs.'
    } },
  'inst-raids': { t: 'Raids', busca: 'braids mutable oscillator model matrix modulation lfo',
    h: `<p>DAWning's big instrument: <b>two oscillators</b> with twenty-nine models each, a filter with its envelope, an amplitude envelope, <b>three LFOs</b>, a <b>cross-modulation</b> section between the two oscillators and an <b>eight-slot modulation matrix</b>. Inspired by the <b>Mutable Instruments Braids</b>.</p>
   <p>The two oscillators are identical and blend with their <b>Level</b> control; out of the box only A sounds. Each has its own octave, semitones and fine tuning, so the second one works as a reinforcement as well as a second voice.</p>
   <h3>The oscillator models</h3>
   <p>Each oscillator's model is picked in its section's <b>drop-down</b>, split into ten <b>families</b>: <i>Basic waveforms</i>; <i>Sub-oscillator</i>; <i>Sync</i>; <i>Multiple voices</i>; <i>Digital filters</i>; <i>Formants and harmonics</i>; <i>FM</i>; <i>String, noise and tables</i>; <i>Grain per cycle</i>; and <i>Toy and percussion</i>. The family of the model you have loaded reads to the right of the section label. Below come <b>Timbre</b>, <b>Color</b> and <b>Level</b>, and on the row underneath <b>Octave</b>, <b>Semitones</b> and <b>Fine</b>.</p>
   <p><b>Timbre</b> and <b>Color</b> mean something different on each of the twenty-nine. Here is what each model does and what its two controls move, in list order, which runs from <b>CSAW</b> —the first one on the original Braids— to <b>HAT</b>:</p>
   <table class="gtab prosa">
     <tr><th>Model</th><th>What it is</th><th>Timbre</th><th>Color</th></tr>
     <tr><td>CSAW</td><td>A saw with a pulse notch on top of it, clipped.</td><td>How wide the notch is.</td><td>How deep it is, and the clipping.</td></tr>
     <tr><td>MORPH</td><td>Runs through four waves in a row: triangle, saw, square and pulse.</td><td>Where you are along that run.</td><td>The pulse width, which only shows at the end of the run.</td></tr>
     <tr><td>SAW/SQR</td><td>A crossfade between a saw and a square.</td><td>The blend between the two.</td><td>The square's pulse width.</td></tr>
     <tr><td>FOLD</td><td>Wavefolder: the wave folds back on itself when it overshoots.</td><td>How hard it is pushed into the fold, ×1 to ×8.</td><td>Crossfades the source wave from triangle to sine.</td></tr>
     <tr><td>BUZZ</td><td>A band-limited impulse train: every harmonic at the same level.</td><td>How many harmonics, 1 to 41 — and never more than fit without aliasing.</td><td>The gain, up to ×3.</td></tr>
     <tr><td>SUB SQR</td><td>A square with a sub-oscillator one octave below.</td><td>How much sub comes into the blend.</td><td>The square's pulse width.</td></tr>
     <tr><td>SUB SAW</td><td>The same with a saw on top.</td><td>How much sub comes into the blend.</td><td><i>Does nothing</i>: a saw has no pulse width.</td></tr>
     <tr><td>SYNC SQR</td><td>Hard sync: a higher square whose cycle the note keeps restarting.</td><td>How much higher it runs, ×1 to ×6 — this is the sync sweep.</td><td>Its pulse width.</td></tr>
     <tr><td>SYNC SAW</td><td>The same with a saw.</td><td>How much higher it runs, ×1 to ×6.</td><td><i>Does nothing</i>, for the same reason.</td></tr>
     <tr><td>×3 SAW</td><td>Three saws at once, tuned to the intervals of a chord.</td><td>The second voice's interval.</td><td>The third's.</td></tr>
     <tr><td>×3 SQR</td><td>The same with three squares.</td><td>The second voice's interval.</td><td>The third's.</td></tr>
     <tr><td>×3 TRI</td><td>The same with three triangles.</td><td>The second voice's interval.</td><td>The third's.</td></tr>
     <tr><td>×3 SINE</td><td>The same with three sines.</td><td>The second voice's interval.</td><td>The third's.</td></tr>
     <tr><td>×3 RING</td><td>The three sines <b>multiplied</b> together instead of added: ring modulation, with the original pitches gone.</td><td>The second voice's interval.</td><td>The third's.</td></tr>
     <tr><td>SWARM</td><td>Seven saws: one in tune and six detuned around it.</td><td>How wide the swarm opens.</td><td>How loud the six on the sides are against the one in the middle.</td></tr>
     <tr><td>ZLPF</td><td>A square through a resonant filter, <b>low-pass</b> output.</td><td>The cutoff, 60 Hz to 9 kHz.</td><td>The resonance: to the left, no peak; to the right, the filter sings.</td></tr>
     <tr><td>ZBPF</td><td>The same filter, <b>band-pass</b> output.</td><td>The cutoff.</td><td>The resonance, the same: it sings to the right.</td></tr>
     <tr><td>ZHPF</td><td>The same filter, <b>high-pass</b> output.</td><td>The cutoff.</td><td>The resonance, the same: it sings to the right.</td></tr>
     <tr><td>VOWEL</td><td>A saw through three resonant formants: it sounds like a sung vowel.</td><td>Moves the three formants together, from half to double — it is the size of the throat.</td><td>Picks the vowel: A, E, I, O, U.</td></tr>
     <tr><td>HARM</td><td>Harmonics added one by one, like an organ.</td><td>How many harmonics, 1 to 12.</td><td>The tilt of the spectrum, from very dark to nearly flat.</td></tr>
     <tr><td>FM</td><td>Two operators: one modulates the other's frequency.</td><td>The index, that is how much it modulates.</td><td>The ratio between the two, in half steps, 0.5 to 8.</td></tr>
     <tr><td>FB FM</td><td>The same, with the modulator fed back into itself.</td><td>The index and the feedback at once: it brightens and then breaks.</td><td>The ratio.</td></tr>
     <tr><td>PLUCK</td><td>Plucked string: a burst of noise trapped in a loop that dies away on its own.</td><td>How hard the pluck is.</td><td>How long the string holds: more Color, more brightness and more tail.</td></tr>
     <tr><td>NOISE</td><td>Noise through a resonant filter, band-pass output.</td><td>The centre of the band, 40 Hz to 9 kHz.</td><td>How wide it is: to the left, almost the whole noise; to the right, a narrow band that whistles.</td></tr>
     <tr><td>WTBL</td><td>The 256 waves and 20 wavetables of the original Braids.</td><td>Scans the table, blending each wave into the next.</td><td>Picks the table out of the twenty.</td></tr>
     <tr><td>VOSIM</td><td>Two squared-sine pulses per cycle. It is the formant synthesis of the seventies, and it sounds like a robot voice.</td><td>The formant frequency, ×1 to ×25.</td><td>How long each pulse takes to die away.</td></tr>
     <tr><td>GRAIN</td><td>A short windowed grain, repeated at the note's frequency.</td><td>How short the grain is.</td><td>The frequency of what sounds inside the grain, ×1 to ×21.</td></tr>
     <tr><td>TOY</td><td>A square, decimated and cut down in resolution: the voice of a talking toy.</td><td>The decimation, 1 to 13.</td><td>The resolution: at the minimum, 7 bits; at the maximum, 1.</td></tr>
     <tr><td>HAT</td><td>Noise through a high pass with a short decay. It works as a noise source with character inside a voice, not only as a hi-hat.</td><td>Opens the high pass.</td><td>How long the decay lasts.</td></tr>
   </table>
   <div class="gnota">One oscillator can play <b>a whole chord by itself</b>: the five <b>×3</b> models and <b>SWARM</b> sound like several voices from a single key, and the chord is picked by Timbre and Color instead of played by you.</div>
   <h3>WTBL, the wavetable</h3>
   <p>The <b>WTBL</b> model carries the <b>256 waves and 20 wavetables of the original Braids</b>, embedded as they are from <code>waves.bin</code> in the Mutable Instruments repository. <b>Color</b> picks the table — male, female, choir, tampura, organ, digital, metallic, bell… — and <b>Timbre</b> scans it step by step, blending each wave into the next.</p>
   <p>What makes a wavetable sound like one is that its steps are <b>different spectra</b> and not the same spectrum more or less open: they are waves drawn one by one, and that is why sweeping Timbre sounds nothing like opening a filter.</p>
   <div class="gnota">Not every table has sixteen steps: <i>piano</i> and <i>drone 2</i> have eight and <i>bell</i> four, and some repeat a wave to stay put for a stretch. That is how it is in the original. And the table change has hysteresis, so an LFO on Color does not chatter between two neighbouring tables.</div>
   <h3>The filter: five models</h3>
   <p><b>MODEL</b> is the section's first button and it decides what the filter is made of. They are the same five <b>Modulor</b> carries, and here they run <b>per voice</b>: every note has its own, with its own state. The second button is the <b>type</b> —LOW PASS, HIGH PASS, BAND PASS or DIRECT—, and below come <b>Cutoff</b>, <b>Resonance</b>, <b>Env →</b> —how far its envelope opens the cutoff, or closes it if negative— and <b>Follow</b> —how much the cutoff rises with the note—; on the row underneath, the filter envelope's attack, decay, sustain and release.</p>
   <ul>
     <li><b>CLEAN</b> — the one that comes selected: a two-pole state variable that saturates nowhere.</li>
     <li><b>MOOG</b> — a four-pole transistor ladder with one saturation at the loop's input. It rounds and fattens; it also gives high pass and band pass by mixing the taps of its four stages.</li>
     <li><b>303</b> — a <b>diode</b> ladder, saturating at every stage. It is a <b>low pass and nothing else</b>, like the machine it imitates, so its type button jumps from LOW PASS to DIRECT.</li>
     <li><b>MS-20</b> — the Korg 35: two poles with the feedback adding and the saturation inside the loop. It rises to a peak without losing bass and, right at the top, takes off and screams; its band pass is its two sections in series.</li>
     <li><b>SEM</b> — a two-pole state variable that damps itself more the louder it goes. The roundest of the four.</li>
   </ul>
   <p><b>DIRECT is not a filter response, it is not going through it</b>, and that is why all five have it: whichever model is selected, the signal comes out untouched, sample for sample. And if a project carries a response the selected model does not have, what sounds is the <b>low pass</b>, which they all have.</p>
   <div class="gnota">There is <b>no drive knob</b> here —the one Modulor, FourMS and Trashpler carry—: each model saturates with its own non-linearity and nothing on top. What does change with level is the <b>resonance</b>: on CLEAN it rises the same whatever happens, and on the other four it rises more the quieter the oscillators are, because the loop goes through a saturation. That is what an analogue filter does. Right at the top the MOOG, the 303 and the MS-20 <b>take off</b>; the SEM never does.</div>
   <div class="gnota">The <b>303</b> is the hungriest: its diode ladder costs about four times the two-pole filter, and it runs per voice.</div>
   <h3>Amplitude, voices and glide</h3>
   <p>The <b>AMPLITUDE</b> section carries the <b>Voices</b> switch at the top: <b>POLYPHONIC</b> shares out up to eight notes at once and <b>MONO</b> plays a single voice. Below, <b>Glide</b> —the time each note takes to arrive, sliding from the one that was sounding; at zero, it jumps— and <b>Volume</b>, and on the row underneath the amplitude envelope: attack, decay, sustain and release.</p>
   <h3>The three LFOs</h3>
   <p>Each with its shape —sine, triangle, saw, square and random— and its rate, which can be free in Hz or <b>synced</b> to a division of the tempo. All three are matrix sources. The third ships very slow, meant as background drift.</p>
   <h3>The modulation matrix</h3>
   <p><b>Eight slots</b>, in a block of two columns, each with a source, a destination, a multiplier and a bipolar amount. The <b>sources</b> are the three LFOs, the filter envelope, the amplitude one, the note's velocity and the note itself. The <b>destinations</b> are grouped in the drop-down:</p>
   <ul>
     <li><b>Oscillators</b> — overall pitch and each one's, timbre, color and level.</li>
     <li><b>Filter</b> — cutoff and resonance.</li>
     <li><b>Filter envelope</b> and <b>Amplitude envelope</b> — attack, decay, sustain and release of each.</li>
     <li><b>WFX</b> — algorithm, timbre, mix and the two input levels.</li>
     <li><b>LFOs</b> — each of the three's frequency, so an LFO can speed up another, or itself.</li>
     <li><b>Output</b> — volume.</li>
   </ul>
   <div class="gnota">The envelopes' <b>times</b> are modulated as a factor, not as a sum: an amount of +1 multiplies by four and −1 divides by four. Adding seconds to a 4 ms attack would mean nothing, and with the factor the control is useful along its whole travel. The same with the LFOs' frequency. <b>Sustain</b>, which is a level and not a time, is summed.</div>
   <div class="gnota">Several slots on the <b>same</b> destination add up, so two sources can pull on one control at once; with opposite signs, one closes what the other opens.</div>
   <p>The <b>multiplier</b>, each row's small drop-down, sets the rate at which the slot reads its LFO: <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> or <b>×8</b>. So one LFO can move the cutoff at its own pace and the timbre at twice that from another slot, without spending another LFO. The slot has no oscillator of its own: it follows the LFO's phase, so it never drifts away from it or from the tempo —with the LFO at 1/4, ×2 lands exactly on 1/8 and ÷2 on 1/2—, not even when another route is moving its frequency. With the <b>random</b> shape, the slot draws a new value on each of its own steps: four per cycle at ×4, one every two cycles at ÷2. It only counts with an LFO as the source; with any other, the drop-down hides.</p>
   <div class="gnota">Changing the multiplier while it plays makes that slot's phase jump, just like changing an LFO's division.</div>
   <h3>WFX and where it is inserted</h3>
   <p>Cross-modulation between the two oscillators, with five of <b>Mars</b>' seven algorithms: <b>XFADE</b>, <b>FOLD</b>, <b>DIGITAL RING</b>, <b>XOR</b> and <b>COMPARATOR</b>. It is what turns two ordinary waves into something metallic or broken. It is switched on with the button in the title, and the <b>Algorithm</b> control walks through them blending each into the next —above it reads which one you are in, or between which—; <b>Timbre</b> is the algorithm's own parameter, <b>Mix</b> balances the plain oscillators against the result of the cross, and <b>Level A</b> and <b>Level B</b> are how much of each oscillator goes in. The small button in the title, <b>Position</b>, decides at what point of the voice it comes in, and it changes completely what you hear:</p>
   <ul>
     <li><b>PRE VCF</b> — the cross comes in <i>before the filter</i>, so the filter and its envelope act on the result. It is the position for using the cross as part of the timbre.</li>
     <li><b>PRE VCA</b> — after the filter and before the amplitude envelope. The cross is not filtered, but it is articulated with the note.</li>
     <li><b>POST VCA</b> — what it ships with: one single cross for the whole mix, after everything.</li>
   </ul>
   <div class="gnota">The first two positions do the cross <b>per voice</b>, each with its own state: in a chord, every note crosses with its own partner. POST VCA does a single cross over the sum of the voices, so intermodulation products appear <i>between different notes</i>, and a chord comes out rougher and brighter. It is not worse: it is another sound, and the classic one of a mono processor at the end of the chain. In exchange, per voice it <b>costs more</b> processor: with eight voices sounding, quite a lot more than with the cross at the end.</div>`,
    notas: {
      mA: 'Oscillator A’s model, out of the 29 available.',
      octA: 'Oscillator A’s octave.', semA: 'Oscillator A’s transposition in semitones.',
      finA: 'Oscillator A’s fine tuning, in cents.',
      timA: 'Oscillator A’s timbre. Its meaning depends on the model.',
      colA: 'Oscillator A’s color. The model’s second parameter.',
      lvlA: 'Oscillator A’s level. At the minimum it is silent.',
      mB: 'Oscillator B’s model, out of the 29 available.', octB: 'Oscillator B’s octave.',
      semB: 'Oscillator B’s transposition in semitones.',
      finB: 'Oscillator B’s fine tuning. Detuning it a few cents against A thickens the sound.',
      timB: 'Oscillator B’s timbre.', colB: 'Oscillator B’s color.',
      lvlB: 'Oscillator B’s level. It ships at the minimum: raise it to have two oscillators.',
      fMod: 'What the filter is made of: CLEAN —the one that comes selected—, MOOG, 303, MS-20 or SEM. The knobs are the same in all five, so you move between them by ear. There is no drive knob here: each model saturates with its own and nothing on top.',
      fType: 'Filter type. DIRECT bypasses it, and all five models have it. Each model offers only the responses it has: the 303 is a low pass and jumps straight to DIRECT.',
      fCut: 'The filter’s cutoff frequency.',
      fRes: 'Resonance. High values make the filter sing.',
      fEnv: 'How much the filter envelope opens (or closes, if negative) the cutoff.',
      fKey: 'Key follow: the cutoff rises with the note, so that the top end does not come out dull.',
      fA: 'Attack of the filter envelope.', fD: 'Decay of the filter envelope.',
      fS: 'Sustain of the filter envelope.', fR: 'Release of the filter envelope.',
      aA: 'Attack of the amplitude envelope.', aD: 'Decay of the amplitude envelope.',
      aS: 'Sustain of the amplitude envelope. At 0 the sound is percussive.',
      aR: 'Release of the amplitude envelope.',
      l1s: 'LFO 1’s shape: sine, triangle, saw, square or random (sample and hold).',
      l1r: 'LFO 1’s rate in Hz, when running free.',
      l1sy: 'Syncs LFO 1 to the project tempo.',
      l1dv: 'LFO 1’s division of the bar when synced.',
      l2s: 'LFO 2’s shape.', l2r: 'LFO 2’s rate in Hz.',
      l2sy: 'Syncs LFO 2 to the tempo.', l2dv: 'LFO 2’s division of the bar.',
      l3s: 'LFO 3’s shape.', l3r: 'LFO 3’s rate in Hz. It ships very slow, meant as background drift.',
      l3sy: 'Syncs LFO 3 to the tempo.', l3dv: 'LFO 3’s division of the bar.',
      fxOn: 'Switches on the cross-modulation section between the two oscillators.',
      fxPos: 'Where the cross enters the voice: PRE VCF (before the filter, so it is filtered), PRE VCA (after the filter, before the envelope) or POST VCA (one single cross for the whole mix, at the end). The first two are computed per voice.',
      fxAlg: 'Walks the five crossing algorithms, blending between them. The panel says which one you are in.',
      fxTim: 'The crossing algorithm’s internal parameter.',
      fxLv1: 'Oscillator A’s level inside the cross.',
      fxLv2: 'Oscillator B’s level inside the cross.',
      fxMix: 'Proportion between the direct oscillators and the result of the cross.',
      m1s: 'Source of matrix slot 1.', m1d: 'Destination of slot 1.',
      m1a: 'Amount of slot 1. It is bipolar: negative runs the modulation backwards.',
      m1x: 'Multiplier of slot 1: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m2s: 'Source of slot 2.', m2d: 'Destination of slot 2.', m2a: 'Amount of slot 2.', m2x: 'Multiplier of slot 2.',
      m3s: 'Source of slot 3.', m3d: 'Destination of slot 3.', m3a: 'Amount of slot 3.', m3x: 'Multiplier of slot 3.',
      m4s: 'Source of slot 4.', m4d: 'Destination of slot 4.', m4a: 'Amount of slot 4.', m4x: 'Multiplier of slot 4.',
      /* Slots 5 to 8, in the matrix's second section. Same meaning as the
         first four: there is simply more room. */
      m5s: 'Source of slot 5.', m5d: 'Destination of slot 5.', m5a: 'Amount of slot 5.', m5x: 'Multiplier of slot 5.',
      m6s: 'Source of slot 6.', m6d: 'Destination of slot 6.', m6a: 'Amount of slot 6.', m6x: 'Multiplier of slot 6.',
      m7s: 'Source of slot 7.', m7d: 'Destination of slot 7.', m7a: 'Amount of slot 7.', m7x: 'Multiplier of slot 7.',
      m8s: 'Source of slot 8.', m8d: 'Destination of slot 8.', m8a: 'Amount of slot 8.', m8x: 'Multiplier of slot 8.',
      mono: 'MONO plays a single voice and allows classic portamento; POLYPHONIC shares out up to eight.',
      glide: 'Portamento: the time it takes to ARRIVE at the next note, not a time constant that approaches without reaching. The ramp is linear in semitones, so an octave takes the same at the bottom as at the top, and it always starts from the pitch that was sounding —also in polyphonic, whichever voice it plays—. The first note jumps: there is nowhere to glide from.',
      vol: 'The instrument’s output volume.'
    } },

  'inst-surgeon': { t: 'Surgeon', busca: 'fm operators algorithm dx7 modulation frequency ratio',
    h: `<p><b>Four-operator</b> FM synthesis with eight algorithms. It is the instrument for bells, metallic basses and the timbres that cannot be made by subtracting.</p>
   <h3>Algorithms</h3>
   <p>The four operators are called <b>C</b> —the carrier, the one you hear—, <b>A</b>, <b>B1</b> and <b>B2</b>. The <b>Algorithm</b> decides who modulates whom, and it is picked with the ◀ ▶ arrows of the ALGORITHM section, which draws the routing and writes its number and name: <b>1 · Series</b>, <b>2 · Double → A</b>, <b>3 · Branch</b>, <b>4 · Three → C</b>, <b>5 · Series + A</b>, <b>6 · B2 → C</b>, <b>7 · Parallel</b> and <b>8 · Additive</b>. They run from the series stack —each operator modulates the next until C: maximum brightness and aggression— to Additive, where only A modulates C and the others sound as they are, split between the two outputs, which is far sweeter.</p>
   <h3>The ratios</h3>
   <p>Each operator has its frequency ratio to the note, in the <b>RATIOS</b> section: <b>C</b>, <b>A</b>, <b>B1</b> and <b>B2</b>. <b>Whole</b> ratios give harmonic spectra —tuned notes—; fractional ratios give inharmonic ones, which is what sounds like metal and percussion.</p>
   <p>The <b>Fixed ratio</b> switch decides how those four controls behave. On <b>FIXED</b>, as it ships, each snaps to the nearest relation of a list of twenty-two —0.25 · 0.5 · 0.75 · 1 · 1.25 … 12 · 14 · 16—, just as on the classic FM machines. On <b>FREE</b> the travel is continuous, for whoever wants to detune on purpose.</p>
   <div class="gnota">In FM the difference between 2.00 and 2.03 is the one between a bell and a beating noise, and hitting exactly 2.00 with the mouse is a matter of luck: on FIXED there is no need. The controls show the ratio they snap to, which is the one you hear.</div>
   <h3>The wave and the tone</h3>
   <p>The <b>PITCH</b> section has four controls. <b>Harm</b> changes the waveform of all four operators at once: in the centre they are pure sines; to the right the whole harmonic series is added and they sound brighter, and to the left only the odd harmonics, and they sound hollow. <b>Detune</b> slightly detunes the operators against each other —beating and width—. <b>Feedback</b> returns to itself the operator that feeds back in each algorithm —B2 in the first seven, A in Additive—: it raises the brightness and, all the way up, reaches noise. And <b>Mix X/Y</b> crossfades between the algorithm's two outputs: at zero only X sounds, the carrier's; turning it up brings in Y, which adds —or puts in its place— one of the modulators as it sounds. Which one depends on the algorithm.</p>
   <h3>Two modulation envelopes</h3>
   <p><b>ENVELOPE A</b> drives operator A and <b>ENVELOPE B</b> the B1 and B2 pair, as their titles say. Each has <b>Attack</b>, <b>Decay</b>, <b>End</b> —the level it stays at while the note goes on— and <b>Level</b>, which is how much it modulates: its branch's modulation index. Beside them, a display draws their shape. That the modulation index falls quickly while the amplitude holds is exactly what makes an electric piano sound like an electric piano.</p>
   <h3>The filter envelope</h3>
   <p>The filter sits at the output of each voice and is <b>LOW PASS</b>, <b>HIGH PASS</b> or <b>BAND PASS</b>, with its <b>Cutoff</b> and <b>Resonance</b>. It can follow the amplitude envelope —<b>= AMP</b>— or have its own, with its own attack, decay, sustain and release on the row underneath: <b>OWN</b>, which is how it ships. With its own you can make short sweeps over long notes, which with the VCA's are impossible.</p>
   <h3>How much envelope reaches the filter</h3>
   <p><b>Env → filter</b> decides the travel. The <b>Cutoff</b> control is the <b>ceiling</b>: with a positive amount the envelope starts low and opens <em>up to</em> the cutoff —up to six octaves below with the amount at the maximum—, and with a negative amount it starts at the cutoff and closes. That way there is travel with any cutoff setting, and the sound is never brighter than the control says.</p>
   <h3>Amplitude and voices</h3>
   <p>Surgeon is polyphonic: up to <b>ten voices</b>. The <b>AMPLITUDE</b> section carries <b>Glide</b> —the time each note takes to arrive, sliding from the previous one; at zero, it jumps— and <b>Volume</b>, and below them the amplitude envelope: attack, decay, sustain and release.</p>
   <h3>LFOs and modulation matrix</h3>
   <p>The same three LFOs and the same eight-slot matrix as Raids: same sources, same grouped drop-down and the same way of reading, so that whoever can use one can use the other. Each LFO has its shape —sine, triangle, saw, square and sample-and-hold random— and runs free in hertz or <b>synced</b> to a division of the bar; the switch changes which of the two controls is shown, because showing both takes up room to say that one of them does nothing.</p>
   <div class="gnota">Each slot also has a <b>multiplier</b>, the small drop-down after the destination: it reads its LFO at <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> or <b>×8</b> of its rate. The slot follows the LFO's phase, so it never drifts from it or from the tempo, and with the random shape it draws a new value on each of its own steps. It only counts with an LFO as the source; with any other, the drop-down hides. It is the same as <b>Raids</b>', where it is told in full.</div>
   <p>The <b>sources</b> are the three LFOs, the filter envelope, the amplitude one, the note's velocity and the note itself. The <b>destinations</b> are grouped: operators (pitch, the four ratios, detune, feedback, mix and the two levels), filter (cutoff and resonance), the four stages of each envelope, the decay of both modulation envelopes, the three LFOs and the volume.</p>
   <div class="gnota">The <b>times</b> are modulated as a factor and not as a sum —±1 multiplies or divides by four—; <b>sustain</b>, which is a level, is summed. <code>Harm</code> is deliberately not a destination: moving that control rebuilds the whole wavetable and doing it per sample would not be modulation.</div>`,
    notas: {
      algo: 'Routing between the four operators, from the series stack to the parallel carriers.',
      ratFijo: 'FIXED snaps the four ratios to the list of classic relations; FREE leaves them continuous.',
      ratC: 'Frequency ratio of operator C to the note.',
      ratA: 'Frequency ratio of operator A.',
      ratB1: 'Frequency ratio of operator B1.',
      ratB2: 'Frequency ratio of operator B2.',
      harm: 'The four operators’ waveform: in the centre, pure sines; to the right, with the whole harmonic series, brighter; to the left, with odd harmonics only, hollow.',
      dtun: 'Slightly detunes the operators against each other: beating and width.',
      fdbk: 'Feedback of the operator that modulates itself. Raising it pushes it towards a saw; fully up it is a saw, not noise. The four operators run at four times the sample rate, so a high index does not fold into noise either; it costs twice what it would otherwise.',
      mix: 'Mix between the algorithm’s two output branches. At 0 only the main one sounds.',
      aAtk: 'Attack of modulation envelope A.',
      aDec: 'Decay of envelope A. Short = brightness that vanishes quickly, like a bell.',
      aEnd: 'Final level of envelope A.',
      aLev: 'How much envelope A modulates. It is its branch’s modulation index.',
      bAtk: 'Attack of modulation envelope B.',
      bDec: 'Decay of envelope B.', bEnd: 'Final level of envelope B.',
      bLev: 'How much envelope B modulates.',
      fType: 'Type of the output filter: LOW PASS, HIGH PASS or BAND PASS.',
      fCut: 'The filter’s cutoff frequency.',
      fRes: 'The filter’s resonance.',
      fEnv: 'How far the envelope moves the filter’s cutoff. At zero the filter does not move and the envelope is not even computed.',
      fEnvProp: 'OWN gives the filter its own envelope; = AMP makes it follow the amplitude one.',
      fA: 'Attack of the filter envelope.',
      fD: 'Decay of the filter envelope.',
      fS: 'Sustain of the filter envelope.',
      fR: 'Release of the filter envelope.',
      ampA: 'Attack of the amplitude envelope.',
      ampD: 'Decay of the amplitude envelope.',
      ampS: 'Sustain of the amplitude envelope.',
      ampR: 'Release of the amplitude envelope.',
      glide: 'Portamento between notes: the time it takes to arrive, gliding in semitones from the previous pitch. The same as in Raids.',
      vol: 'Output volume.',
      l1s: 'LFO 1’s shape.', l1r: 'LFO 1’s rate in hertz, when running free.',
      l1sy: 'LFO 1’s sync: free in hertz or tied to a division of the bar.',
      l1dv: 'LFO 1’s division of the bar when synced.',
      l2s: 'LFO 2’s shape.', l2r: 'LFO 2’s rate in hertz.',
      l2sy: 'LFO 2’s sync.', l2dv: 'LFO 2’s division of the bar.',
      l3s: 'LFO 3’s shape.', l3r: 'LFO 3’s rate in hertz. It ships very slow, meant as background drift.',
      l3sy: 'LFO 3’s sync.', l3dv: 'LFO 3’s division of the bar.',
      m1s: 'Source of matrix slot 1.', m1d: 'Destination of slot 1.', m1a: 'Amount of slot 1, bipolar.', m1x: 'Multiplier of slot 1: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m2s: 'Source of slot 2.', m2d: 'Destination of slot 2.', m2a: 'Amount of slot 2.', m2x: 'Multiplier of slot 2: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m3s: 'Source of slot 3.', m3d: 'Destination of slot 3.', m3a: 'Amount of slot 3.', m3x: 'Multiplier of slot 3: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m4s: 'Source of slot 4.', m4d: 'Destination of slot 4.', m4a: 'Amount of slot 4.', m4x: 'Multiplier of slot 4: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      /* Slots 5 to 8, in the matrix's second section. Same meaning as the
         first four: there is simply more room. */
      m5s: 'Source of slot 5.', m5d: 'Destination of slot 5.', m5a: 'Amount of slot 5.', m5x: 'Multiplier of slot 5: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m6s: 'Source of slot 6.', m6d: 'Destination of slot 6.', m6a: 'Amount of slot 6.', m6x: 'Multiplier of slot 6: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m7s: 'Source of slot 7.', m7d: 'Destination of slot 7.', m7a: 'Amount of slot 7.', m7x: 'Multiplier of slot 7: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m8s: 'Source of slot 8.', m8d: 'Destination of slot 8.', m8a: 'Amount of slot 8.', m8x: 'Multiplier of slot 8: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.'
    } },

'inst-fourms': { t: 'FourMS', busca: 'fourms 4ms ensemble oscillator enosc matthias puech dan green ensemble oscillators scale root spread detune balance twist warp fold chebyshev segment pulsar crush cross modulation phase microtonal just intonation bohlen pierce messiaen carlos drone',
    h: `<p><b>FourMS</b> is <b>4ms Company</b> and <b>Matthias Puech</b>’s <b>Ensemble Oscillator</b>: sixteen sine oscillators tuned to a <b>scale</b> and twisted together. Every note it receives plays the whole ensemble, with the note as the pitch of the lowest one. It is a port of the module’s firmware, published as open source; what the module lacks —filter, envelopes, LFOs and matrix— DAWning adds, as in the other synths.</p>
   <h3>The ensemble</h3>
   <p>Each oscillator’s pitch is the previous one’s plus the <b>Spread</b>, and all of them go through the <b>scale</b>: each oscillator falls between two notes of the scale and plays both, each with its share. That is why spread and root can move without an out-of-tune glissando: the oscillators <b>move from one note to the next</b> by crossfading. <b>Continuous</b> says how: at 0 they jump from note to note; at 100 they crossfade across the whole stretch, and what you hear is a slide that always lands on notes of the scale.</p>
   <p>The <b>scale</b> is chosen in the menu above the display. They are the module’s thirty, in three groups: <b>TWELVE SEMITONES</b> —octaves, fifths, triads, the chromatic and a few more—; <b>OCTAVE</b> —the harmonic series, the Pythagorean and just scales and the five- and seven-note temperaments—; and <b>FREE</b>, the ones that do not repeat at the octave: the spiral of just fifths, Messiaen’s modes, Bohlen-Pierce, which repeats at the twelfth, and Wendy Carlos’s alpha and beta scales.</p>
   <p><b>Root</b> shifts the ensemble within the scale: what moves is not the note you play but where the stack begins. <b>Oscillators</b> says how many sound, from one to sixteen. <b>Balance</b> tilts the level: negative favours the lows, positive the highs, and in the middle they all sound alike. <b>Detune</b> pulls the oscillators away from their notes, each a little more than the previous one and alternately up and down: a little and the ensemble breathes; a lot and it beats. The <b>Stereo</b> switch shares the oscillators between the two sides: <b>ALTERNATE</b>, one to each side; <b>LOWS | HIGHS</b>, the low half to the left; or <b>LOWEST | REST</b>, the lowest alone on the left.</p>
   <p>The display draws the ensemble of a C4: each line is an oscillator, at its pitch, pointing up if it goes left and down if it goes right, and as long as its level.</p>
   <h3>The shapes</h3>
   <p>Each oscillator is a sine that goes through two distortions and is modulated by the others. All three live in the <b>SHAPE</b> section, one per row: the amount on the left and, beside it, the switch that picks the mode. <b>TWIST</b> bends the phase: <b>FEEDBACK</b> returns the output to its own phase and the sine turns towards a sawtooth; <b>PULSAR</b> squeezes each cycle into its beginning and leaves the rest silent —more amount, shorter and brighter pulses—; <b>CRUSH</b> mixes the phase’s bits with themselves and gives something broken and digital. <b>WARP</b> bends the wave: <b>FOLD</b> folds it over itself, <b>CHEBYSHEV</b> runs through the Chebyshev polynomials —each adds a harmonic— and <b>SEGMENTS</b> passes it through eight piecewise-linear functions, from straight to jagged.</p>
   <p><b>CROSS</b> is phase modulation between the oscillators: <b>FROM THE LOWEST</b>, the lowest modulates all the others; <b>CHAINED</b>, each the next; <b>FROM THE HIGHEST</b>, the highest modulates all. A little adds brightness; a lot is a cascaded FM that falls apart.</p>
   <div class="gnota">The three amounts fade out by themselves on high oscillators, as on the module: a 5 kHz oscillator is not folded like a 100 Hz one, so the highs do not alias into noise. That is why raising Warp changes the lows more than the highs.</div>
   <h3>Pitch, filter and envelopes</h3>
   <p><b>Octave</b> and <b>Fine</b> transpose everything. In <b>POLY</b> four notes sound, each with its own ensemble; in <b>MONO</b>, one, and each note glides from the previous one in the <b>Glide</b> time, a control that only appears in MONO. <b>Volume</b> sits apart, in OUTPUT.</p>
   <p>The <b>FILTER</b> is any of the five in the house —<b>CLEAN</b>, <b>MOOG</b>, <b>303</b>, <b>MS-20</b> and <b>SEM</b>—, with its <b>Resonance</b>, moved by its envelope (<b>Filter env.</b>), the note (<b>Key tracking</b>) and velocity (<b>Filter vel.</b>). <b>Drive</b> pushes the signal against the model’s saturation: it brings in odd harmonics, flattens the peaks and makes the resonance bite. On CLEAN, which does not saturate, it does not appear. Wide open and with nothing moving it, CLEAN is not there. <b>FILTER ENV.</b> and <b>ENVELOPE</b> are two ADSRs; <b>Volume vel.</b> says how much velocity rules the level.</p>
   <h3>LFOs and modulation</h3>
   <p>Raids’ three LFOs and eight-slot matrix, with the usual sources —the LFOs, the filter envelope, velocity, the note and a per-note <b>Random</b> between 0 and 1— and as destinations what the module had on its CV inputs: <b>Root</b>, <b>Spread</b>, <b>Detune</b>, <b>Balance</b>, <b>Twist</b>, <b>Warp</b> and <b>Cross</b>; plus <b>pitch</b>, <b>cutoff</b> and <b>resonance</b>, <b>volume</b>, <b>pan</b>, each LFO’s rate and the four stages of both envelopes —<b>attack</b>, <b>decay</b>, <b>sustain</b> and <b>release</b> of the ENVELOPE and of the FILTER ENV.—. The ensemble ones move the control, in travel: an LFO on Spread is someone turning it.</p>
   <div class="gnota">Each slot also has a <b>multiplier</b>, the small drop-down after the destination: it reads its LFO at <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> or <b>×8</b> of its rate. The slot follows the LFO's phase, so it never drifts from it or from the tempo, and with the random shape it draws a new value on each of its own steps. It only counts with an LFO as the source; with any other, the drop-down hides. It is the same as <b>Raids</b>', where it is told in full.</div>
   <p>On the envelopes, <b>times</b> are multiplied —with the amount at +1 the stage lasts four times as long, at −1 a quarter— and the <b>sustains</b> are added to the control. They are worked out per note: with <b>Velocity</b> as the source, a hard note can attack faster than a soft one, and with <b>Random</b> each note gets its own envelope.</p>
   <div class="gnota">A slow LFO on <b>Root</b> with Continuous up high is the sound of the module: the chord climbs and falls through the scale without ever leaving it.</div>
   <div class="gaviso gnota">What is not like the original. The module is a single ensemble that always sounds; here each note is an ensemble, with its envelope. Left out are <b>Freeze</b> —holding the pitches— and <b>learning</b> your own scales from a keyboard: the thirty scales are the factory ones.</div>`,
    notas: {
      esc: 'The scale the oscillators are tuned to. Thirty, in three groups: twelve semitones, octave and free.',
      raiz: 'Shifts the ensemble within the scale, in semitones: where the stack begins, not the note that sounds.',
      disp: 'How much each oscillator rises from the previous one, before going through the scale.',
      desaf: 'Pulls each oscillator away from its note, each a little more, alternating direction.',
      bal: 'Tilts the level: negative favours the lows, positive the highs.',
      nosc: 'How many oscillators sound, from 1 to 16.',
      cont: 'How the oscillators move from one note of the scale to the next: at 0 they jump, at 100 they crossfade fully.',
      est: 'How the oscillators are shared between left and right: alternating, lows on one side and highs on the other, the lowest alone, or MONO: all of them on both sides, at the same power. With a single oscillator, ALTERNATING leaves it on the left.',
      tMod: 'FEEDBACK, PULSAR or CRUSH: how each oscillator’s phase is bent.',
      tw: 'Amount of Twist.',
      wMod: 'FOLD, CHEBYSHEV or SEGMENTS: how each oscillator’s wave is bent.',
      wa: 'Amount of Warp.',
      xMod: 'Who modulates whom: the lowest all the others, each the next, or the highest all the others.',
      xm: 'Amount of phase modulation between oscillators.',
      oct: 'Transposes everything in octaves.',
      fino: 'Fine tuning, in cents.',
      gl: 'In MONO, the time a note takes to glide from the previous one.',
      mono: 'POLY, four voices; MONO, one, with glide.',
      fMod: 'The filter model: CLEAN, MOOG, 303, MS-20 or SEM.',
      ft: 'LOW-, BAND- or HIGH-pass. The 303 only has low-pass.',
      cut: 'Cutoff frequency. Wide open and with nothing moving it, the filter does not act.',
      res: 'Filter resonance.',
      fKey: 'How closely the cutoff follows the note: at 100 %, octave for octave, from C4.',
      fEnv: 'How far the filter envelope moves the cutoff: up to five octaves, up or down.',
      fVel: 'How much low velocity darkens.',
      fDrv: 'How hard the signal is pushed against the model\u2019s saturation: odd harmonics and flattened peaks. It does not appear on CLEAN, which does not saturate.',
      fa: 'Filter envelope attack.', fd: 'Filter envelope decay.',
      fs: 'Filter envelope sustain.', fr: 'Filter envelope release.',
      a: 'Volume envelope attack.', d: 'Volume envelope decay, down to the Sustain.',
      s: 'Sustain: the level while the key is held.', r: 'Release: how long the sound lasts after the key is let go.',
      vVol: 'How much velocity rules the volume. At 0, all notes sound the same.',
      vol: 'Output volume.',
      ...fmsNotasGuia(true)
    } },

'inst-padsoniq': { t: 'Padsoniq', busca: 'padsoniq pad pads textures harmonics bandwidth profile bell choir strings voices tables spectrum random phases inharmonic bells drones atmospheres',
    h: `<p><b>Padsoniq</b> makes pads, choirs and textures another way: instead of moving oscillators, it draws a <b>spectrum</b>. Each harmonic is widened into a small bell —its <b>profile</b>— the wider the higher it is, and the whole spectrum, with random phases, becomes a long table that loops without being heard. The result is that of many slightly detuned voices that never repeat the same way, at no extra cost: each note only reads its table.</p>
   <h3>Harmonics and profile</h3>
   <p>In <b>HARMONICS</b> you pick the shape they come from —sine, saw, square, triangle, pulse or organ—, how many there are, the <b>Brightness</b> (tilting them towards highs or lows) and how loud the <b>Even</b> ones are. The picture shows the first thirty-two. In <b>PROFILE</b> is the shape of each harmonic's bell: Gauss, square or double exponential, its base and width, the multiplier that repeats it, a ripple and an envelope on top; the picture is the bell.</p>
   <h3>Bandwidth and position</h3>
   <p><b>Bandwidth</b>, in cents, changes the sound the most: with little, almost a still wave; a bit more, a choir; a lot, a coloured noise. The <b>Width scale</b> says how it grows towards the highs. DISCRETE <b>Mode</b> leaves each harmonic on one line and CONTINUOUS joins them. In <b>POSITION</b> the harmonics move away from the series —stretched, shrunk, rippled, offset— for bells, metals and inharmonic sounds.</p>
   <h3>Quality</h3>
   <p>The tables are made when any of these controls changes —200 ms after the last one, without stopping the page— and play in the notes already sounding without cutting them. In <b>QUALITY</b> are their size (at 128 k, almost three seconds at 48 kHz before repeating), how many per octave, how many octaves they cover and around which note, and the phase <b>Seed</b>: another seed gives another table with the same spectrum. Two Padsoniq with the same controls share their tables.</p>
   <h3>Voice, filter and envelopes</h3>
   <p>There are sixteen voices. With <b>STEREO</b>, each channel reads the table at a different point: the same note, wide. Each voice has its <b>AMPLITUDE</b> (attack, decay, sustain, release and how much velocity counts), a low-, band- or high-pass <b>FILTER</b> with resonance, key and velocity tracking, and the <b>FILTER ENV.</b>, which moves the cutoff up to six octaves up or down. In <b>VOICE</b> are transpose, tuning, portamento and bend range.</p>
   <h3>Modulation</h3>
   <p>In <b>LFO</b> and <b>MODULATION</b> there are three LFOs, free or synced, and eight slots. Each slot takes a <b>source</b> —an LFO, velocity, note, a per-note random, the mod wheel, aftertouch, expression (CC 11), per-note bend, slide or pressure (MPE), or the sustain pedal— to a per-voice <b>destination</b>: pitch (an amount of 1 is twelve semitones), volume, pan, cutoff (five octaves), resonance, envelope to cutoff, or an LFO's rate. From the factory, the mod wheel opens the filter.</p>
   <p>It comes with <b>109 factory sounds</b>, all at the same loudness: pads, strings, choirs and voices, keys, bells, brass, basses, textures, drones and experimental.</p>
   <div class="gnota">With no voices sounding, Padsoniq stops computing. It works in 128-sample blocks and a note enters the nearest one, a little over a millisecond from its place. On export, the tables are made before starting, and each note's starting point comes from a seed: two exports give the same result.</div>`,
    notas: { ...padsNotasGuia('en') } },
'inst-borg': { t: 'Borg', busca: 'borg organ tonewheel drawbars percussion vibrato chorus scanner rotary speaker horn drum leslie hammond b3 preamp overdrive spring reverb manual upper lower pedals pgm registration jazz gospel rock',
    h: `<p><b>Borg</b> is a <b>tonewheel organ</b> like the Hammond B-3, with its rotary speaker: 91 wheels with their crosstalk, three manuals —upper, lower and pedals— with their drawbars, percussion, the scanner vibrato and chorus, a tube preamp with overdrive, a spring reverb and the speaker with horn and drum each spinning at its own pace. It has no voices: each key is a key, and they all sound. It reads and writes setBfree <b>.pgm</b> registrations.</p>
   <h3>The registration</h3>
   <p><b>LOAD .PGM</b> opens a registration file: from one with several you pick from the list, and its first line, <b>Add the registrations to my presets</b>, saves them all in the presets folder. <b>SAVE .PGM</b> writes the sounding registration. <b>Manual</b> says what the notes play; with the upper one, the <b>Lower split</b> and the <b>Pedal split</b> send the low notes to the other manuals: two manuals and pedals on a single keyboard.</p>
   <h3>The drawbars</h3>
   <p>Each manual has nine drawbars, from 0 (in) to 8 (fully out), one per footage: 16' and 5⅓' (the brown ones), 8', 4', 2⅔', 2', 1⅗', 1⅓' and 1'. There are no round knobs: drag a drawbar down to pull it out and up to push it in, or use the mouse wheel, one step at a time. The pedals have two, 16' and 8'.</p>
   <h3>Percussion and vibrato</h3>
   <p><b>PERCUSSION</b> adds a harmonic to the upper manual —the second or the third— that sounds on the keystroke and dies away, fast or slow, normal or soft. It only sounds again once every key is released: played legato it does not repeat. The scanner <b>VIBRATO</b> has three vibratos (V1 to V3) and three choruses (C1 to C3), on the upper manual, the lower or both.</p>
   <h3>Preamp, speaker and output</h3>
   <p>The <b>PREAMP</b> overdrives like tubes: <b>Input</b> says how much, <b>Character</b> goes from smooth to rough. The <b>SPEAKER</b> spins stopped, slow or fast; on a change the horn speeds up at once and the drum, heavier, takes its time. The drum can go its own way, and <b>NO SPEAKER</b> bypasses it. <b>ROTORS</b> holds the revolutions per minute and the acceleration and braking times of each; <b>TONEWHEELS</b>, key click and crosstalk. <b>Expression</b> is the volume pedal: expression (CC 11) multiplies it.</p>
   <h3>Modulation</h3>
   <p><b>LFO</b> and <b>MODULATION</b> hold three LFOs, free or synced to the tempo, and eight slots. Each slot takes a <b>source</b> —an LFO, velocity, the note, a per-note random value, the mod wheel, pressure, expression (CC 11), each note's pitch bend, slide or pressure (MPE), or the sustain pedal— to a <b>destination</b>, with a positive or negative <b>amount</b>. Everything belongs to the whole organ and reads the last note: expression, volume, the preamp, the reverb, the upper drawbars —in steps, as when moving them—, the rate of each LFO and <b>Fast speaker</b>, which goes fast above one half and stops below minus one half. From the factory, the mod wheel sets the speaker to fast.</p>
   <p>It comes with <b>129 factory registrations</b>, all at the same loudness: setBfree's 37 and 92 more of jazz, gospel, church, rock, blues, funk, pop, theatre, flutes and reeds, pedal basses, keyboard splits, pads and oddities of the speaker and the wheels.</p>
   <div class="gnota">With no keys down and whatever was sounding already gone —reverb and speaker too—, Borg stops computing. It works in 128-sample blocks and a note enters the nearest one, a little over a millisecond from its place. Tuning, key click, crosstalk, percussion times, rotors, microphones and NO SPEAKER rebuild the organ: changing them restarts the keys held down.</div>`,
    notas: { ...borgNotasGuia('en') } },
'inst-obi': { t: 'Obi', busca: 'obi polyphonic analog subtractive two oscillators saw pulse sync cross modulation filter two poles four poles xpander unison fxp fxb patch bank pad brass bass lead',
    h: `<p><b>Obi</b> is an <b>analog polyphonic</b> synthesizer of up to <b>32 voices</b>. Each voice has two oscillators, a mixer with noise and ring modulator, a filter with two ways of working, two envelopes and its own LFO; above them there is another LFO for all. It reads and writes OB-Xf <b>.fxp</b> patches and reads OB-Xd .fxp patches and <b>.fxb</b> banks, with their values as they are.</p>
   <h3>The patch</h3>
   <p><b>LOAD .FXP</b> opens a single patch or a bank: a bank shows the list to choose from, and its first line, <b>Add the bank to my presets</b>, saves them all in the presets folder, each with its category. <b>SAVE .FXP</b> writes the sounding patch. Beside them, the engine <b>Volume</b>, which is part of the patch, and the output <b>Level</b>, in decibels.</p>
   <h3>Voices</h3>
   <p><b>Voices</b> says how many notes sound at once; with one, the instrument is monophonic. <b>UNISON</b> stacks the <b>Unison voices</b> on each note, spread by the <b>Unison detune</b>: the fat sound of leads and basses. <b>Portamento</b> glides the pitch from note to note. <b>Priority</b> decides which note stays when voices run out, and <b>legato</b> which envelopes carry on without restarting when a note arrives over another. <b>HQ</b> computes the voices at twice the rate, with less aliasing.</p>
   <h3>Oscillators and mixer</h3>
   <p>Each oscillator has a <b>saw</b> and a <b>pulse</b> switched on separately (both at once add up; neither gives a triangle). <b>Pitch 1</b> and <b>Pitch 2</b> go from −24 to +24 semitones, and <b>Detune</b> spreads oscillator 2 so the two beat. The pulse <b>Width</b> is shared, and <b>Offset 2</b> narrows the second one further. <b>SYNC</b> restarts oscillator 2 with 1 —moving its pitch sweeps the harmonics— and <b>X-mod</b> modulates 2’s frequency with 1, from a metallic shine to noise. <b>OSC 2 FIXED</b> keeps the second at a pitch that does not follow the key. <b>Brightness</b> limits the treble before the filter.</p>
   <p><b>ENV. TO OSC.</b> sends the filter envelope to the pitch and the pulse width, of one or both oscillators, upwards or inverted: a bass’s pitch punch, a sync sweep. The <b>MIXER</b> holds each oscillator’s level, the <b>ring</b> —the product of both, bell-like— and white, pink or red <b>noise</b>.</p>
   <h3>The filter</h3>
   <p>With <b>2 POLES</b> (12 dB per octave) the <b>Mode</b> goes smoothly from low-pass to notch to high-pass, <b>BAND-PASS</b> turns it into a band-pass and <b>PUSH</b> takes it towards self-oscillation. With <b>4 POLES</b> (24 dB) it is a darker low-pass, and <b>XPANDER</b> gives it fifteen modes —low, high, band, notch and phaser, one to four stages—, chosen with the <b>Xpander</b> knob. <b>Resonance</b> at maximum whistles on its own; <b>Env.</b> is how much the envelope opens it and <b>Keys</b> how much the cutoff follows the note.</p>
   <h3>Envelopes and LFOs</h3>
   <p>Both envelopes, filter and amplitude, have four stages, with the attack <b>Curve</b> and <b>Velocity</b>, which says how much the strength of the note changes them. The filter one can be <b>INVERTED</b>.</p>
   <p><b>LFO A</b> is one for all voices and <b>LFO B</b>, one per voice. Its wave is a mix of three pairs: sine or triangle, pulse or saw, sample & hold or sample & glide. <b>TEMPO SYNC</b> turns the rate into note values. The buttons choose where it goes: each oscillator’s pitch, the cutoff, each pulse width and the volume, each off, on or inverted (INV.); <b>Pitch/cut</b> and <b>Width/vol.</b> are the two amounts.</p>
    <h3>Modulation</h3>
    <p><b>LFO 1 · 2 · 3</b> and <b>MODULATION</b> hold three more LFOs, free or synced to the tempo, and eight slots. Each slot takes a <b>source</b> —an LFO, velocity, the note, a per-note random value, the mod wheel, pressure, expression (CC 11), each note's pitch bend, slide or pressure (MPE), or the sustain pedal— to a <b>destination</b>, with a positive or negative <b>amount</b>. <b>Pitch</b> is per note, up to two octaves, and goes through the pitch bend of the note's channel: with the <b>MPE range</b> at 0 it does not move. The other destinations move the control from where the patch leaves it —the cutoff up to six octaves, the rest over their whole travel— and read the last note: volume, the filter, the oscillators, the mixer, LFOs A and B, portamento, unison detune and the rate of each LFO.</p>
   <h3>Tuning, variation and pan</h3>
   <p><b>TUNING</b> gathers transpose, fine tuning, the bend wheel range up and down —or on oscillator 2 only—, the mod wheel vibrato (sine or square, with its rate) and the <b>MPE range</b>: each note goes on its own channel, so per-note bend from a clip or an MPE controller moves only that note. <b>VARIATION</b> makes each voice a little different in portamento, cutoff, envelopes and level, and <b>PAN</b> places each of the first eight voices in the stereo field: new notes move from one to the next.</p>
   <p>It comes with <b>619 factory patches</b> in the fourteen categories, all at the same loudness: basses, leads, pads, brass, strings, keys, organs, bells, percussion, effects and a full General MIDI set. Each one carries its author’s name in the description.</p>
   <div class="gnota">With no notes and whatever was sounding already gone, Obi stops computing. The engine computes four voices at once: sixteen sounding stay under 4 % of a core, twice that with HQ. It works in 32-sample blocks and a note enters the nearest one, less than half a millisecond from its place.</div>`,
    notas: { ...obiNotasGuia('en') } },
'inst-bishop': { t: 'Bishop', busca: 'bishop fm six operators dx7 syx sysex bank voice algorithm operator carrier modulator feedback envelope scaling lfo e.piano bell bass',
    h: `<p><b>Bishop</b> is a <b>six-operator FM</b> synthesizer. Each operator is a sine oscillator with its own envelope; depending on the <b>algorithm</b>, some are heard —the <b>carriers</b>— and others modulate the frequency of the rest —the <b>modulators</b>—, which gives the electric pianos, bells, brass and punchy basses no other kind of synthesis produces. It reads and writes DX7 <b>.syx</b> voices and banks byte for byte: what you load sounds as it was programmed.</p>
   <h3>The algorithm</h3>
   <p>The drawing in the first section is the current algorithm, one of <b>32</b>: carriers at the bottom joined to the output; above, each modulator over what it modulates, and the loop is the <b>feedback</b>, the operator that modulates itself. Each box is filled to its output level, and a switched-off one looks faint. <b>Clicking a box</b> selects that operator for editing; the button above does the same.</p>
   <p>Below, the <b>voice name</b> —ten characters, what fits in a .syx—, <b>LOAD .SYX</b> and <b>SAVE .SYX</b>. Load takes a single voice or a 32-voice bank: a bank shows a list to choose from, and its first line, <b>Add the bank to my presets</b>, saves all 32 in the presets folder, each with a category from its name. Save writes the current voice as a single-voice .syx.</p>
   <h3>The operator</h3>
   <p>The <b>OP</b> section is the selected operator. <b>Level</b> is its output: for a carrier, the volume; for a modulator, how much it modulates, which is brightness. In <b>RATIO</b> the frequency follows the note —<b>Coarse</b> is the multiple and <b>Fine</b> tunes in between—, and in <b>FIXED</b> it always sounds at the same hertz, for hits and noises that do not change with the key. Above, the frequency as text. <b>Detune</b> moves the operator slightly apart: two that almost match beat. <b>Vel sens.</b> and <b>Mod sens.</b> say how much velocity changes it and how much amplitude modulation reaches it.</p>
   <p>The <b>ENVELOPE</b> has four <b>rates</b> and four <b>levels</b>: it rises to level 1, moves to 2, reaches 3 and stays there while the note lasts; on release it goes to 4. A rate of 99 is almost instant and a low one takes seconds. The drawing below shows it.</p>
   <p><b>SCALING</b> makes an operator change across the keyboard: from the <b>Point</b>, the depth and curve on each side raise or lower its level —a modulator that fades in the treble so it does not shriek—, and <b>Rate/key</b> speeds up the envelopes towards the top, like a short string that dies sooner.</p>
   <h3>Pitch, LFO and controllers</h3>
   <p>The <b>PITCH ENV.</b> moves the tuning of all operators with its four rates and levels; 50 is the note. The <b>LFO</b> is one per voice, with six shapes, its delay, fixed pitch and amplitude depths and the pitch sensitivity, which also scales what the wheel and the other controllers do.</p>
   <p><b>LFO 1 · 2 · 3</b> and <b>MODULATION</b> hold three LFOs, free or synced to the tempo, and eight slots. Each slot takes a <b>source</b> —an LFO, velocity, the note, a per-note random value, the mod wheel, pressure, expression (CC 11), each note's pitch bend, slide or pressure (MPE), or the sustain pedal— to a <b>destination</b>, with a positive or negative <b>amount</b>. The per-voice destinations are pitch (up to two octaves), volume, the level of each operator (up to 36 dB over its envelope: on a modulator, the brightness), feedback and the two depths of the DX7 LFO, pitch (vibrato) and amplitude (tremolo); the ones for the whole instrument are the OUTPUT cutoff and resonance and the rate of each LFO, which read the last note. By default the wheel brings in the vibrato. Each note's pitch bend (MPE) also moves only its own voice, with the <b>MPE range</b>.</p>
   <p><b>PITCH</b> holds transpose, fine tuning, pitch bend range, <b>Voices</b> (up to 16), <b>Portamento</b>, <b>MONO</b> —one note at a time that moves to the next without restarting— and <b>GLISSANDO</b>, portamento in semitones.</p>
   <h3>Output</h3>
   <p>The <b>Engine</b> chooses how operators are computed. <b>MARK I</b>, the default, works at low resolution and has a grain of its own you hear in tails and feedback; <b>MODERN</b> is clean; <b>OPL</b> uses the clipped waves of two-operator FM chips. After it come a resonant low-pass <b>filter</b>, which does nothing at 100 %, and the <b>volume</b>.</p>
   <p>It comes with <b>1,047 factory voices</b> across the fourteen categories, all at the same loudness: electric pianos, clavinets, organs, brass, strings, bells, marimbas, basses, pads, effects. Each keeps the name it has in its bank.</p>
   <div class="gnota">With no notes and nothing left ringing, Bishop stops computing. A voice is very cheap: sixteen at once stay under 5 % of a core. The engine works in 64-sample blocks and a note lands in the nearest one, less than a millisecond from its place.</div>`,
    notas: { ...bshNotasGuia('en') } },
'inst-choirucca': { t: 'Chorail', busca: 'chorail choirucca voice choir vowel vowels formants sing singer choral soprano tenor bass alto child whisper humming closed mouth aah ooh glottis breath vibrato speech',
   h: `<p><b>Chorail</b> sings <b>vowels</b>: from a soloist to a choir of eight per note. It uses no samples: each voice is a <b>throat</b> that buzzes —the glottis opening and closing at the pitch of the note— and a <b>mouth</b> that colours it with five resonances, the <b>formants</b>, which are what make an A sound like an A.</p>
   <h3>The voice</h3>
   <p>The <b>voice type</b> sets where the formants come from and how high they sit: <b>BASSES</b> and <b>TENORS</b> are male voices, <b>ALTOS</b> and <b>SOPRANOS</b> female, and <b>CHILDREN</b> treble voices. It does not change the pitch: a soprano can sing low and will sound like a woman singing low.</p>
   <p>The <b>Vowel</b> moves along the path <b>U O A E I</b>, the mouth going from closed and round to open and spread; between two letters you hear a blend of both. The drawing is that path as phonetics draws it —first formant downwards, second to the left— for the chosen voice type: the filled dot is the Vowel, and <b>clicking the path</b> puts it there. With <b>Speech</b>, each note goes from the Vowel to <b>Vowel 2</b> in that time, the mouth opening fast and then settling (the hollow dot and the dotted line); U to A is a «wow», I to A a «yow». <b>Random</b> makes each note lean towards a vowel of its own.</p>
   <h3>Formants and throat</h3>
   <p><b>Shift</b> raises or lowers every formant without touching the pitch: down is an enormous throat, up a tiny one. <b>Tracking</b> moves them with the key, as happens in a real voice. <b>Resonance</b> narrows them (clearer vowels that end up ringing) or widens them (duller ones), and <b>Mouth</b> closes it: the vowel turns into the nasal murmur of humming.</p>
   <p><b>Glottis</b> is how it closes: low is a soft, dark voice; high a pressed, bright one, singing loud. Velocity and pressure raise it. <b>Breath</b> mixes in escaping air; at the very top the voice fades and only a <b>whisper</b> is left. <b>Human</b> is what is never still in a voice: a slow drift of pitch and level.</p>
   <h3>The choir</h3>
   <p><b>Singers</b> is how many sing each note, 1 to 8. Each has its own detune, its own vibrato, its own drift, a slightly different vowel (<b>Spread</b>), a slightly late <b>entry</b>, like a choir that does not attack together, and its own place in the stereo field (<b>Width</b>). With just one it is a soloist, in the centre.</p>
   <h3>Vibrato, amplitude and pitch</h3>
   <p><b>VIBRATO</b> has its rate, its depth and a <b>delay</b>: on long notes it arrives late and fades in, the way singers do. The <b>mod wheel</b> adds depth. <b>AMPLITUDE</b> is an attack, decay, sustain and release envelope, plus velocity sensitivity. <b>PITCH</b> holds the octave, fine tuning, <b>Voices</b> (up to 16 notes at once), <b>Portamento</b>, the pitch bend and MPE ranges and <b>MONO</b>, one voice moving from note to note without starting over.</p>
   <p>With an MPE controller, each note's pitch bend moves only that note, <b>slide</b> takes it towards I and <b>pressure</b> presses it and lifts it. Channel pressure does the same to every note, expression (CC11) lowers the volume and the sustain pedal holds notes.</p>
   <h3>LFOs and modulation</h3>
   <p>Three <b>LFOs</b> and an <b>eight-slot matrix</b>, the same as in Raids: each LFO with its shape, free in hertz or tied to the bar, and each slot with its source, its destination, its bipolar amount and its <b>multiplier</b>, which reads the LFO from ÷8 to ×8 without ever drifting away from it. The sources are the three LFOs, <b>Velocity</b>, the <b>Note</b>, a <b>Random</b> value that changes with every note, the amplitude <b>envelope</b>, per-note expression (pitch bend, slide and pressure) and the sustain pedal. The destinations are <b>Pitch</b>, the <b>Vowel</b>, the formant shift and resonance, closed mouth, glottis, breath, human, choir detune, vibrato depth and rate, <b>Volume</b> and each LFO's rate. Everything works per note: a slow LFO on the Vowel makes the choir sing “wah-wah”, and Random on the Vowel gives every note its own syllable.</p>
   <p>It comes with <b>111 factory presets</b>, all at the same loudness: choirs, soloists, pads, stabs, basses, whispers, hums, textures and experiments.</p>
   <div class="gnota">With no notes and nothing left ringing, Chorail stops computing. Each singer costs: eight notes of three singers are twenty-four voices; sixteen of eight, a hundred and twenty-eight, and the processor will feel that. Notes come in on 32-sample blocks, less than half a millisecond from their place.</div>`,
   notas: { ...crNotasGuia('en') } },
'inst-retrochips': { t: 'Retrochips', busca: 'retrochips chip chiptune 8 bit 16 bit console video game atari 2600 tia commodore c64 sid 6581 8580 nes famicom 2a03 vrc6 fds pc engine huc6280 genesis mega drive ym2612 sn76489 game boy dmg snes s-dsp brr playstation spu n64 arpeggio echo tracker kit lfo matrix modulation',
    h: `<p><b>Retrochips</b> plays the sound chips of <b>nine consoles and home computers</b>, from 1977 to 1996, each the way it sounded: its channels, its sample format and rate, its interpolation, its envelopes and its echo or reverb. Every console brings <b>sixteen sounds</b> —four basses, four keys, four leads and four of its own— and <b>two kits</b>.</p>
   <ul>
    <li><b>Atari 2600</b> — the TIA: dividers and polynomial counters; its notes only land near the scale, as on the console.</li>
    <li><b>Commodore 64</b> — the SID: triangle, saw, pulse, noise and their combinations, ring, sync and its filter; the effect’s <b>Chip</b> picks the 6581 or the 8580, and the combined waveforms are the ones a real chip of each reads back.</li>
    <li><b>NES</b> — the 2A03 (two pulses, the triangle, the noise, the 1-bit samples) and the Famicom’s expansion chips: VRC6, FDS, N163 and 5B.</li>
    <li><b>PC Engine</b> — the HuC6280: 32-step 5-bit wavetables, its LFO, the DDA and the CD-ROM’s ADPCM.</li>
    <li><b>Genesis</b> — the YM2612, four-operator FM with its 9-bit DAC, and the SN76489.</li>
    <li><b>Game Boy</b> — two pulses, the 4-bit wave channel and the noise, left, right or both.</li>
    <li><b>SNES</b> — the S-DSP: BRR samples at 32 kHz with Gaussian interpolation and the echo through its eight-tap filter.</li>
    <li><b>PlayStation</b> — the SPU: ADPCM samples at 44.1 kHz and its reverb.</li>
    <li><b>N64</b> — ADPCM samples mixed at 22 or 32 kHz, with room, echo, chorus or flanger.</li>
   </ul>
   <h3>Console and sound</h3>
   <p>The <b>CONSOLE</b> menu picks the machine, and beside it you read its chip and year. The <b>SOUND</b> menu picks one of its sixteen sounds, grouped as basses, keys, leads and its own, or one of its two kits; above it you read what it is made of. Each sound has <b>its own four knobs</b>, with their names —the pulse width, the duty cycle, the wave, the cutoff, the decay, the arpeggio speed…—, and changing the console or the sound brings them back to their factory values. Those that are a switch show their position: the wave, the octave, a pulse’s duty or the arpeggio mode.</p>
   <p>The 2600, the C64, the NES and the Game Boy play <b>one note at a time</b>, as their music did: letting go of a key brings back the one still held, and on the arpeggio sounds keys held together play as an <b>arpeggio</b>, a note a frame —a single key arpeggiates its chord—. The others play real chords, up to eight notes.</p>
   <p>With a <b>kit</b>, the eleven parts sit on the usual drum notes —36 the kick, 38 the snare, 41, 45 and 48 the toms, 37 the rim, 39 the clap, 42 and 46 the closed and open hat, 49 the crash and 56 the last one— and also in a row from middle C (60–70). The four knobs become <b>Tune</b>, <b>Decay</b>, <b>Tone</b> and <b>Level</b>, and move all eleven at once; at 50 they are as they come.</p>
   <h3>Effect</h3>
   <p>The four <b>EFFECT</b> knobs are the console’s. On the first six, the <b>Echo</b> is the trackers’ one: the same line again, quieter and on another channel, at a tempo interval from 1/16 to 1/2, with its <b>Repeats</b>; how much you hear is the <b>Send</b>. The third changes the machine —the NTSC or PAL <b>Region</b>, the C64’s <b>Chip</b>, the Genesis’s or Game Boy’s <b>Model</b>, the PC Engine’s mono or stereo sound— and the fourth is the <b>TV</b> it was heard through, or the Game Boy’s speaker. On the SNES they are the echo’s delay, feedback and filter and how much is heard; on the PlayStation, the reverb type, its depth, its feedback and its tone; on the N64, the effect, its amount, its feedback and the mixing rate.</p>
   <h3>Play</h3>
   <p><b>Send</b> is how much goes to the echo or reverb. <b>Pan</b> places the sound where the console could: centre on the mono ones, left, right or centre on the Genesis and the Game Boy, anywhere on the rest. <b>Glide</b> slides from one note to the next. <b>Vel. sens.</b> says how much the volume follows how hard you play; playing very hard also marks the accent. The <b>mod wheel</b> adds a vibrato, and the pitch wheel bends by its <b>range</b>. <b>Fine</b> and <b>Volume</b> are under CONSOLE.</p>
   <p>It comes with <b>180 factory presets</b>: every console’s sixteen sounds and two kits, and the Commodore 64’s again with the 8580, sorted by console and all at the same loudness.</p>
   <h3>LFO and modulation</h3>
   <p>Three <b>LFOs</b> —sine, triangle, saw, square or random, free in hertz or tied to the bar— and an <b>eight-slot matrix</b>: each slot takes a <b>source</b> to a <b>destination</b> with its <b>amount</b>, positive or negative. The sources are the three LFOs, the <b>velocity</b>, the <b>note</b> and a <b>random</b> value of the last note played, and the <b>mod wheel</b>. The destinations are the <b>pitch</b> (up to two octaves up or down), the <b>sound’s four knobs</b> —whatever each sound calls them—, the <b>effect’s four</b>, the <b>pan</b>, the <b>send</b>, the <b>volume</b> (±24 dB) and <b>each LFO’s rate</b>. With an LFO as the source, the <b>multiplier</b> reads it from ÷8 to ×8. The matrix stays as it is when another console or sound is chosen.</p>
   <div class="gnota">No sample is a recording: each comes from a program that models the instrument and stores it in its console’s format. With no notes and what was sounding already gone —echo and reverb included—, Retrochips stops computing; playing, a whole console stays under 2 % of a core. A note lands in the nearest 64-sample block, less than a millisecond from its place.</div>`,
   notas:{ ...rtcNotasGuia('en') } },
'inst-cztop': { t: 'CZ-Top', busca: 'cztop cz-top cz casio cz-1 cz-101 cz-230s phase distortion syx sysex tone line dco dcw dca window resonance ring noise envelope eight steps vibrato lfo matrix modulation',
    h: `<p><b>CZ-Top</b> is a <b>phase distortion</b> synthesizer, the synthesis of the Casio CZ. Each line reads a sine with its phase bent: the more it bends, the more the wave looks like a saw, a square or a pulse, and the envelope that bends the phase acts as a filter with no filter there. That gives the round basses, opening brass, strings, pianos and digital bells of the CZ. It reads and writes CZ-1 <b>.syx</b> tones and those of the earlier CZs, byte for byte: what you load sounds as it was programmed.</p>
   <h3>The tone</h3>
   <p>The first section draws two cycles of the line being edited: faint, the unbent sine; on top, the wave with its phase bent as far as its DCW envelope goes. Below it, the <b>tone name</b> —sixteen characters, the CZ-1's—, <b>LOAD .SYX</b> and <b>SAVE .SYX</b>. Loading takes a single tone or several in a row: from several you get a list to pick from, and its first line, <b>Add the tones to my presets</b>, saves them all to the presets folder, each in its category by name. Saving writes the sounding tone as a CZ-1 .syx.</p>
   <p><b>Lines</b> picks what sounds: <b>LINE 1</b>, <b>LINE 2</b>, both (<b>1 + 2′</b>) or the first twice (<b>1 + 1′</b>); in the last two the second is detuned as <b>DETUNE</b> says. <b>Octave</b> moves the whole tone up or down. <b>Modulation</b> mixes the two lines: <b>RING</b> multiplies the second by the first, which keeps sounding underneath, and <b>NOISE</b> scrambles the second's pitch with noise, for hits, winds and dirty metals.</p>
   <h3>The line</h3>
   <p>Each line has a <b>Wave</b> and an optional <b>Second wave</b>, alternating cycle by cycle: two different waves merge into a single richer one, with some of the octave below. <b>RESONANCE</b> is the wave that imitates a resonant filter; with it, the <b>Window</b> sets the contour —SAW, TRIANGLE or TRAPEZOID—, and the other windows are combinations a .syx can hold. <b>Level</b> is the line's volume. When a line is silent with the chosen lines, its title says so.</p>
   <h3>The envelopes</h3>
   <p>Each line has three: <b>DCO</b>, pitch; <b>DCW</b>, how far the phase bends, which is brightness; and <b>DCA</b>, volume. Each has <b>eight steps</b>, each with its <b>rate</b> (R) and the <b>level</b> (L) it reaches; <b>Sustain</b> is the step it holds while the key stays down and <b>End</b> the last one. The rate is a speed: a big jump takes longer than a small one at the same rate. The section's drawing shows it step by step, with the sustain marked. Beside it, <b>Key</b> closes the wave and speeds up the volume towards the treble, and <b>Vel sens.</b> says how much note velocity changes it.</p>
   <h3>Detune and vibrato</h3>
   <p><b>DETUNE</b> moves the second line by octaves, semitones and a sixty-step <b>Fine</b>, up or down: a few cents give the beating of two oscillators, a fifth gives a chord. The <b>VIBRATO</b> has four waves, a <b>Delay</b> that lets it in gradually, its <b>Rate</b> and its <b>Depth</b>.</p>
   <h3>Play</h3>
   <p><b>Brightness</b> opens or closes every wave at once without touching the envelopes. The mod wheel adds vibrato (<b>Wheel</b>) and pressure, channel or per note with MPE, opens the wave (<b>Pressure</b>). Also the <b>pitch bend</b> and its range, the <b>MPE range</b>, <b>Fine</b>, the <b>Voices</b> (up to 16), <b>Portamento</b>, <b>MONO</b> —one note at a time, moving to the next without restarting— and the <b>volume</b>.</p>
   <h3>LFO and modulation</h3>
   <p>Three <b>LFOs</b>, each with its shape —sine, triangle, saw, square or random—, free in hertz or tied to a division of the bar. <b>MODULATION</b> is an eight-slot matrix: each slot takes a <b>source</b> —the LFOs, line 1's DCW envelope, velocity, the note, a random value per note, each note's MPE expression or the sustain pedal— to a <b>destination</b> with its <b>amount</b>, positive or negative. The destinations are pitch, the second line's detune, vibrato depth, the brightness of both lines or of one, the volume of both or of one, the rate of every envelope and the rate of each LFO. With an LFO as the source, the <b>multiplier</b> reads it from ÷8 to ×8. Everything is read once per 16-sample step, as the envelopes move.</p>
   <p>It comes with <b>168 factory tones</b>, all at the same loudness: the 64 of the CZ-1, those of the CZ-230S and a few free CZ-101 tones, spread across the categories by name. Each keeps the name it has in its bank.</p>
   <div class="gnota">With no notes, nothing left ringing and no matrix slot in use, CZ-Top stops computing. Envelopes and notes work in 16-sample blocks: a note lands less than half a millisecond from its place.</div>`,
    notas: { ...cztNotasGuia('en') } },
  'inst-morty': { t: 'Morty', busca: 'morty matrix matrix-6 matrix-6r matrix-1000 oberheim syx sysex dco cem3396 oscillator pulse saw noise sync filter resonance fm envelope ramp tracking matrix modulation unison portamento vibrato lfo bank',
    h: `<p><b>Morty</b> is an analog polysynth with digitally clocked oscillators, the architecture of the Oberheim <b>Matrix-6</b> and <b>Matrix-1000</b>: two oscillators, a resonant 24 dB per octave filter, three envelopes, two LFOs, two ramps and a ten-connection matrix. It does not only imitate the sound of the chip: it also follows the pace at which the machine's processor serves the voices, which is what gives its envelopes their punch. It reads and writes its <b>.syx</b> sounds.</p>
   <h3>The sound and .syx files</h3>
   <p>The first section draws two cycles of the mixed oscillators, before the filter, and below them the three envelopes, with the one being edited on top. At the bottom, the <b>name</b> —eight characters, what fits in a .syx—, <b>LOAD .SYX</b> and <b>SAVE .SYX</b>.</p>
   <p>Loading takes Matrix-6, 6R and 1000 sounds and banks, and several files at once: a single sound is applied right away; from several you get a list to pick from, and its first line, <b>Add the sounds to my presets</b>, saves them all to the presets folder, each in its category by name or, if the name says nothing, by how it is built. Matrix-1000 sounds often come without a name: they take the file's and their number. The controls use the machine's numbers, mostly 0 to 63, so a loaded sound reads the same as on its panel.</p>
   <h3>The oscillators</h3>
   <p>Each <b>DCO</b> gives a <b>pulse</b>, with its <b>Width</b>, and a <b>saw</b> that <b>Shape</b> gradually folds into a triangle; the second also has <b>noise</b>. <b>Pitch</b> goes up in semitones and <b>Detune</b> separates the second from the first: 3 or 4 thicken, 10 already beats. <b>Sync</b> makes the second restart the first, from soft to hard: with it, moving DCO 1's pitch with an envelope or an LFO gives the classic metallic sweep. <b>LFO 1</b> goes straight to pitch and <b>LFO 2</b> to pulse width. The second can stop following the keyboard (<b>FIXED</b>), and both can add a <b>click</b> at the start of the note.</p>
   <h3>Mix and filter</h3>
   <p><b>Mix</b> balances the two oscillators. <b>VCA 1</b> is the volume of the sound and <b>VCA 2</b> the one envelope 2 opens, note by note. The filter has <b>Cutoff</b> and <b>Resonance</b>: from 60 up it self-oscillates, and with <b>KEYBOARD</b> that oscillation stays in tune, like a whistle you can play. <b>FM</b> moves the cutoff with DCO 1 at audio rate: with the filter closed and resonant you get bells and metals. Envelope 1 opens the filter, envelope 3 the FM, and pressure both.</p>
   <h3>Envelopes, LFOs and ramps</h3>
   <p>The switch in each section picks which <b>envelope</b> or <b>LFO</b> the controls show. Envelopes have a <b>Delay</b> before the attack and can be triggered by the first key of a legato, by every note or by LFO 1; the options with a <b>0</b> make them restart from the bottom, <b>DADR</b> skips the sustain and <b>FULL</b> runs the whole course even if you release the key.</p>
   <p>LFOs run free or <b>to tempo</b>, at a division, and each voice has its own. <b>SAMPLE</b> takes the value of another source on every cycle. <b>Ramps</b> rise once per note: with the LFO level at 0 and its ramp turned up, the LFO fades in. <b>Tracking</b> is a five-point curve that reshapes a source —the keyboard, velocity, an envelope— so you can then use it in the matrix.</p>
   <h3>Modulation</h3>
   <p>The matrix has <b>ten connections</b>, each with its <b>source</b>, its <b>destination</b> and its <b>amount</b>, positive or negative. The sources are the envelopes, the LFOs, vibrato, the ramps, the keyboard, portamento, tracking, velocity and release velocity, pressure, pitch bend, the wheel, expression, the pedal and each note's slide (MPE). The destinations reach both oscillators, the mix, the filter, both VCAs, every stage of the three envelopes, the LFOs and portamento. Everything runs per voice.</p>
   <h3>Vibrato and voice</h3>
   <p><b>VIBRATO</b> is one more LFO, shared by all voices, that comes up with the <b>Wheel</b> or sounds <b>Always</b>. In <b>VOICE</b>, <b>ROTATE</b> gives each note a different voice, <b>REASSIGN</b> gives it back the one that last played it, <b>ROB</b> cuts the oldest and <b>UNISON</b> stacks all six, or all <b>twelve</b>, on a single note. There you also find <b>Portamento</b> with its curves, the <b>Bend</b> range, the <b>MPE range</b>, <b>Tuning</b> and <b>Drift</b>, which detunes each voice slightly. <b>Stereo</b> spreads them across the two sides.</p>
   <p>It comes with <b>one hundred factory sounds</b>, all at the same loudness.</p>
   <div class="gnota">The options that do not fit in a .syx —voices, stereo, drift, tempo-synced LFOs, vibrato and volume— are saved in presets and in the project, but not in the file. With no notes and nothing left ringing, Morty stops computing.</div>`,
    notas: { ...MORTY.notasGuia('en') } },
  'inst-oktowallet': { t: 'Oktowallet', busca: 'oktowallet wavelet wavelets haar daubechies symlet coiflet bands atoms subtractive additive scale filter window position sparsity source phase drawbars morph',
    h: `<p><b>Oktowallet</b> makes sound with <b>wavelets</b>. One cycle of the wave is split into <b>eleven bands</b>, one per octave of harmonics, and each band is made of <b>atoms</b>: small wiggles of the same shape, one spanning the whole cycle in band 1, two in band 2, four in band 3, up to 1,024 in band 11. A Fourier harmonic lasts the whole cycle; an atom sits in one place, so you can say <i>where</i> in the cycle something happens, and that gives timbres an ordinary filter cannot.</p>
   <p>It has two engines that play alone or mixed with <b>A/B mix</b>. The button at the top, <b>A · SUBTRACTIVE</b> / <b>B · ADDITIVE</b>, only chooses which one the panel shows; everything else —filter, window, envelopes, LFOs, voice and effects— is shared.</p>
   <h3>The wavelet</h3>
   <p>The drawing is one cycle of the wave as it sounds with the filter and window as set; faint, the unfiltered wave, and at the foot, how much of each band gets through. The <b>Wavelet</b> is the shape of the atoms: <b>Haar</b> is a step, hard and bright, with crisp edges; the <b>Daubechies</b>, <b>Symlet</b> and <b>Coiflet</b> wavelets get longer and smoother, and the longer one is, the better it keeps one octave apart from the next. The same wave and the same filter sound different with another wavelet.</p>
   <p><b>Wavelet 2</b> and <b>Morph</b> build the same sound with a second wavelet and move from one to the other; LFO 1 and the mod envelope move it too.</p>
   <h3>Engine A: the source and the scale filter</h3>
   <p>Engine A starts from a wave —saw, square, pulse, triangle, sine or a cycle of noise— and takes bands away. <b>Sparsity</b> keeps only the largest atoms, as a lossy codec does: halfway, the wave simplifies into a few atoms and sounds glassy. <b>Phase</b> slides the wave inside the cycle before splitting it: unfiltered it sounds the same, but the atoms sit on a fixed grid and the moved wave lands on other ones, so with the filter cutting the timbre changes. Moved by LFO 2, it scans through those timbres.</p>
   <p>The <b>FILTER</b> cuts bands, not frequencies: <b>Cutoff</b> runs from band 0 to 12, <b>Slope</b> says how much each band drops past the cutoff and <b>Resonance</b> lifts the band at the cutoff, never self-oscillating. With <b>Key trk</b> at 100 % the bands follow the note and the cutoff stays on the same harmonic across the keyboard. A square with Haar is a single atom and won't filter; for gradual sweeps on a square, use a long wavelet.</p>
   <h3>Engine B: atoms, bands and scale</h3>
   <p>Engine B writes the atoms directly. The <b>Pattern</b> sets the sign of each one: with <b>RAMP</b> every band is a single harmonic —with a long wavelet almost a sine, like octave drawbars on an organ—; <b>MIRROR</b>, <b>ALTERNATE</b>, <b>WALSH</b> and <b>IMPULSE</b> give other structures, and <b>RANDOM</b> one of a hundred fixed patterns picked by the <b>Seed</b>. The eleven <b>BANDS</b> are their levels, and <b>Tilt</b> slopes them: at −6 dB/b each band plays at half the one below, and with Haar and RAMP that is a sawtooth built from steps.</p>
   <p>The <b>SCALE</b> gives every band its own envelope: all rise over the <b>Attack</b>, which <b>Spread</b> pulls apart —right, the low bands arrive first and the detail later; left, the other way round—, band 1 decays with <b>Body</b>, band 11 with <b>Bright</b> and the ones between in between, down to the <b>Sustain</b>. So a note can start bright and settle on the fundamental, like a plucked string, or bloom slowly.</p>
   <h3>Window, envelopes and LFOs</h3>
   <p>The <b>WINDOW</b> limits the filter to part of the cycle: <b>Position</b> places it, <b>Width</b> says how much it covers and <b>Depth</b> how strong it is. Outside the window the whole wave plays; inside, the filtered one, and moving it with LFO 1 gives a sweep unlike any filter.</p>
   <p><b>AMPLITUDE</b> is the volume envelope, with velocity sensitivity. <b>MOD ENV</b> is a second envelope that moves the cutoff (<b>Env →</b> in the filter) and the morph. <b>LFO 1</b> moves the pitch, the cutoff, the window and the morph; <b>LFO 2</b> moves one of the filter or window controls, or the source phase, up or down. Both run <b>FREE</b>, in hertz, or in <b>SYNC</b>, in note values of the project tempo. The mod wheel adds up to half a semitone of vibrato with LFO 1.</p>
   <p><b>MODULATION</b> is eight slots: each one takes a <b>source</b> —the two LFOs, the mod envelope, velocity, the note, a random value that changes on every note, each note's MPE bend, slide or pressure, or the mod wheel— to a <b>target</b> —the pitch, up to two octaves; the cutoff, up to twelve bands; the slope, the resonance, the window position, width or depth, the morph or the voice volume— with an <b>amount</b> that goes up or down. It all works per voice: with velocity or the note on the cutoff, every note of a chord sounds different.</p>
   <h3>Sub, voice and effects</h3>
   <p>The <b>SUB</b> is a sine, triangle or square oscillator one or two octaves below. In <b>VOICE</b>: octave, fine tune, up to 16 <b>Voices</b> (1 is mono), <b>Glide</b> with its mode —<b>POLY</b>, every voice glides from its previous note; <b>LEGATO</b>, only when playing legato—, <b>Unison</b> of up to four copies with its detune and width, and the <b>MPE range</b>. With an MPE controller each note's pitch bend moves only its voice, slide moves the window along the cycle and pressure opens the filter; channel pressure does the same for all of them.</p>
   <p>In <b>EFFECTS</b>: drive, a triple chorus that widens pads, strings and organs, a ping-pong delay (free or at the tempo) and a reverb. <b>OUTPUT</b> has the engine <b>Level</b>, ahead of a soft limiter, and the <b>Volume</b>, which is what the presets come set with.</p>
   <p>It ships <b>253 factory presets</b> in thirteen categories, all at the same loudness. The leading letter says what plays: <b>A</b>, <b>B</b> or both (<b>AB</b>); those ending in <b>Shift</b> are variants that LFO 2 moves through the source phase.</p>
   <div class="gnota">Changing the wave, wavelet, sparsity, phase, pattern or seed rebuilds the layers of the cycle while it plays, one per block, and they come in with a crossfade; a note that starts from silence waits for them, so an export always plays with the right settings. With no notes and the effect tails gone, Oktowallet stops computing. Eight voices of a unison pad take about 15 % of a core.</div>`,
    notas: { ...okwNotasGuia('en') } },
'inst-elemental': { t: 'Elemental', busca: 'elemental elements mutable instruments mi gillet physical modelling modal resonator exciter bow blow strike mallet string strings karplus ominous bell marimba flute pipe reverb space freeze',
    h: `<p><b>Elemental</b> is <b>Elements</b>, <b>Mutable Instruments</b>’ physical modelling module: an <b>exciter</b> —a bow, a blow and a strike, which can be mixed— sets a <b>resonator</b> going —a body with 52 modes, a string or five strings—, and its <b>reverb</b> comes after. It is the module’s code, compiled: with one voice and the same settings it sounds, sample for sample, the same as the module. What the module does not have —several voices, the LFOs and the matrix— DAWning adds.</p>
   <h3>The exciter</h3>
   <p>Three excitation sources, each with its level, sounding at once:</p>
   <ul>
     <li><b>Bow</b> — a bow rubbing: it sounds for as long as the note lasts. <b>Timbre</b> is its brightness, which the resonator’s <b>Brightness</b> trims when it is low.</li>
     <li><b>BLOW</b> — air: a breath noise read in grains. <b>Flow</b> changes how the grains are read, from a smooth breath to a turbulent one, and <b>Timbre</b> its colour. Past two thirds of the level, the blow also wakes the module’s <b>tube</b>, which sounds on its own, like a reed: that is where organs and clarinets come from.</li>
     <li><b>STRIKE</b> — what hits once at the start of the note. <b>Mallet</b> picks what hits: up to 40 %, recorded samples of mallets, sticks and brushes; from 40 to 60 %, a synthesized mallet; from 60 to 80 %, a plectrum; and from 80 to 100 %, <b>particles</b>, a patter that keeps going on its own while the note lasts. <b>Timbre</b> is its brightness. Past 80 % of the level the strike gets no louder: what rises is how much of the mallet itself is heard at the output, without going through the resonator.</li>
   </ul>
   <p><b>Contour</b> is the envelope of the bow and the blow. On the left, a short hit —it rises and falls without holding— that lengthens towards 40 %; from 40 to 60 % sustain appears and grows; on the right it holds fully for as long as the note lasts, with a shorter attack the further right it goes. The strike does not follow it: it always hits at the start.</p>
   <p><b>Velocity</b> says how much each note’s velocity rules the <b>strength</b>, which on the module is the STRENGTH input: more strength is more level on all three exciters. At 0 every note plays at medium strength, like the module with nothing in that input; at 100 % a soft note barely sounds and a full one is some 15 dB above it.</p>
   <h3>The resonator</h3>
   <p>The switch picks the model, and its four controls change meaning with it:</p>
   <ul>
     <li><b>MODAL</b> — a vibrating body: <b>52 modes</b>, each a resonant filter tuned to a frequency. <b>Geometry</b> says where they fall: at the bottom, on the harmonic series of a string or a tube; towards the middle they spread out like those of a bar or a marimba; at the top they are those of a plate and a bell, inharmonic. <b>Brightness</b> damps the high modes sooner or lets them ring; <b>Decay time</b> is how long all of them last —it is the module’s DAMPING, which, despite its name, lets them ring longer the higher it goes—; <b>Position</b> is where the body is excited, and with it changes which modes sound loudest, like plucking a string nearer or further from the bridge. Position moves on its own, slowly and slightly, as on the module.</li>
     <li><b>STRING</b> — a Karplus-Strong string. Geometry becomes its <b>Spread</b>, the dispersion: at the bottom, harmonic; going up, stiff like a piano’s, more and more inharmonic, and in the last quarter a tremor is added that roughens it.</li>
     <li><b>STRINGS</b> — five strings tuned to a <b>Chord</b>: the note, an octave below and three more. Geometry picks the chord from eleven: <b>Octave</b>, <b>m7</b>, <b>Minor</b>, <b>m add9</b>, <b>m add11</b>, <b>Fifths</b>, <b>add11</b>, <b>add9</b>, <b>Major</b>, <b>maj7</b> and <b>sus4</b>. Past half of the Brightness, the bridge curves like a sitar’s and the strings buzz against it.</li>
     <li><b>OMINOUS</b> — the module’s hidden synthesizer, which on Elements is woken by a combination of controls at power-up: two <b>FM</b> oscillators with feedback, two filters and a spatializer that makes the sound turn. The same controls move something else, and the panel says so: in <b>OSCILLATOR 1</b> and <b>OSCILLATOR 2</b>, each one’s <b>Level</b>, frequency <b>Ratio</b> and amount of <b>FM</b>; in EXCITER, the <b>Detune</b> between the two and the <b>Feedback</b>; in FILTER, the filter <b>Mode</b>, the <b>Cutoff</b>, how far the <b>Envelope</b> moves it and the <b>Distance</b>, from still in the centre to turning around you.</li>
   </ul>
   <div class="gnota">The two string models are <b>in tune</b> across the keyboard, also with <b>Geometry</b> in the curved bridge (below 24) and in the stiffness (above 26), where the module raises the pitch by anything from a few cents to more than two semitones: the stiffness still stretches the upper harmonics and the bridge still buzzes, but the fundamental lands on the note. MODAL is in tune too.</div>
   <h3>Space</h3>
   <p><b>Space</b> is the module’s SPACE control, and it does three things along its travel. Up to 5 % the left output is the <b>exciter alone</b> and the right one the resonator, as on the module’s two outputs; from 5 to 10 % the exciter goes away; from there on the resonator opens into stereo, and from 60 % the <b>reverb</b> comes in, growing and lengthening to the end. <b>FROZEN</b> leaves the reverb ringing forever and lets nothing else in, like the module’s SPACE pushed past its end stop with its CV input.</p>
   <p><b>Unit</b> is the device’s serial number. Elements reads it at power-up and takes five small differences from it —how much and how fast Position moves, the diffusion and colour of the reverb and the exciter’s signature—, so no two modules sound exactly alike. Here there are 256.</p>
   <h3>Pitch and voices</h3>
   <p><b>Octave</b> and <b>Fine</b> transpose everything. <b>Voices</b> goes from 1 to 4. With <b>one</b>, Elemental is the module: the last note rules, and a note played over another excites the resonator again without cutting it. With more, each note has its own exciter and resonator; the reverb is one for all of them. Each voice costs as much as a whole one.</p>
   <p>The <b>per-note pitch bend</b> (MPE) moves its voice’s pitch by the <b>MPE range</b>.</p>
   <h3>LFOs and modulation</h3>
   <p>Raids’ three LFOs and eight-slot matrix, each slot with its multiplier. The sources: the LFOs, <b>Velocity</b>, <b>Note</b>, a per-note <b>Random</b> and per-note expression. The destinations are what the module had on its CV inputs and a little more: <b>Pitch</b>, <b>Contour</b> and <b>Strength</b>, each exciter’s level and two controls, the resonator’s four, <b>Space</b> and each LFO’s rate. Everything is computed per note except Space, which is one for all of them: there only the LFOs count.</p>
   <div class="gnota">As on the module, the engine runs at <b>32 kHz</b>: what it plays goes no higher than about 15 kHz, and that is part of its colour. With the project at another rate it is converted, without delaying anything. A note goes into the nearest 16-sample block, less than a quarter of a millisecond from its place.</div>
   <div class="gnota">It costs about <b>3 %</b> of a core per voice. With no notes, not frozen and what was sounding already gone, it stops computing.</div>
   <p>It comes with <b>eighteen factory presets</b>: marimba, kalimba, drum, glass bell and plate gong with the STRIKE; plucked string, bass, chord harp and a dub stab with the string models; a bowed cello, a flute, an organ pipe and a prepared piano; a bow-and-air pad and drone; a rain of particles; and two OMINOUS.</p>
   <div class="gnota"><b>Where it comes from.</b> The exciter, the resonator, OMINOUS, the reverb and their tables are the code of Elements, by Émilie Gillet, under the MIT licence, compiled to WebAssembly. The voices, Velocity, Unit as a control, the LFOs and the matrix are DAWning’s. On the module several controls carry an attenuator for their CV input; here the matrix plays that part.</div>`,
    notas: {
      env: 'The envelope of the bow and the blow: short on the left, sustained on the right.',
      vel: 'How much velocity rules the strength of the three exciters. At 0, every note at medium strength.',
      arN: 'Level of the Bow. In OMINOUS, the Detune between the two oscillators.',
      arT: 'Brightness of the bow. In OMINOUS, the Feedback.',
      soN: 'Level of the BLOW; past two thirds it wakes the tube. In OMINOUS, the level of oscillator 1.',
      soF: 'How the air grains are read, from smooth to turbulent. In OMINOUS, the frequency ratio of oscillator 1.',
      soT: 'Colour of the blow. In OMINOUS, the FM of oscillator 1.',
      goN: 'Level of the STRIKE; past 80 % the mallet is heard at the output. In OMINOUS, the level of oscillator 2.',
      goM: 'What hits: mallet samples, a synthesized mallet, a plectrum or particles. In OMINOUS, the ratio of oscillator 2.',
      goT: 'Brightness of the strike. In OMINOUS, the FM of oscillator 2.',
      mdl: 'The resonator: MODAL, STRING, STRINGS or OMINOUS.',
      geo: 'MODAL: from string to bar, plate and bell. STRING: the dispersion. STRINGS: the chord. OMINOUS: the filter mode.',
      bri: 'How much the high modes ring. In OMINOUS, the filter cutoff.',
      amo: 'How long the resonator lasts: higher, longer. In OMINOUS, how far the envelope moves the filter.',
      pos: 'Where the resonator is excited. In OMINOUS, the distance: from still to turning.',
      oct: 'Transposes everything in octaves.',
      fino: 'Fine tuning, in cents.',
      voc: 'How many notes sound at once, from 1 to 4. With one, the last one rules, like the module.',
      mpr: 'How many semitones each note’s pitch bend (MPE) moves its pitch.',
      spc: 'The module’s SPACE: the exciter alone on the left at the very bottom, then stereo and, from 60 %, the reverb.',
      frz: 'FROZEN: the reverb rings forever and nothing else gets in.',
      uni: 'The device’s serial number: five small differences from one module to another.',
      vol: 'Output volume.',
      ...fmsNotasGuia(true)
    } },

'inst-pdsynth': { t: 'PdSynth', busca: 'pure data pd synth synthesizer patch polyphony notein poly fm organ pad bass macros',
    h: `<p><b>PdSynth</b> is a <b>synth</b> made from a <b>Pure Data</b> patch: the same Pd as <b>PdFX</b> (Pd vanilla with ELSE and cyclone), but as an instrument. The track's notes reach it through <code>[notein]</code> —pitch and velocity, in their place within the block— and the patch does its own polyphony: the factory ones, eight voices with <code>[poly]</code>. A released note arrives as velocity 0, as in MIDI.</p>
   <h3>The patch</h3><ul><li><b>The name</b>, when pressed, opens the <b>factory patches</b>: polyphonic, pads, basses, keys and leads, built with alias-free oscillators, FM, an additive organ and filtered noise.</li><li><b>LOAD</b> opens a <code>.pd</code> of yours, with its abstractions if you choose them at the same time; it is saved in the project. The patch gets the notes with <code>[notein]</code> and sends the sound out through <code>[dac~ 1 2]</code>.</li><li><b>VIEW</b> opens it in a window, to see it and play its controls while it sounds, as in PdFX.</li><li>In DAWning for Mac, <b>EDIT</b> opens it in desktop Pd to change it while it plays, as in PdFX.</li><li>If Pd cannot create an object, the panel says which.</li></ul><h3>The macros and the output</h3><p>Up to <b>eight macros</b>, the ones the patch declares, as in PdFX: a comment <code>dw.pN Name min max unit curve default</code> and an <code>[r dw.pN]</code>. In the factory ones, the filter, the envelope (attack, decay, sustain, release) and what is special to each. <b>Volume</b>, the output, in dB.</p><div class="gnota">When a patch opens, Pd is set up on the audio thread: you may hear a short dropout at that moment. Notes are as precise as one Pd tick, 64 samples (1.3 ms at 48 kHz).</div>` },
'inst-pddrums': { t: 'PdDrums', busca: 'pure data pd drum machine drums patch kick snare hihat general midi kit macros',
    h: `<p><b>PdDrums</b> is a <b>drum machine</b> made from a <b>Pure Data</b> patch: the same Pd as <b>PdFX</b> (Pd vanilla with ELSE and cyclone), but as an instrument. Each note is a drum, on the General MIDI map: <b>36</b> kick, <b>37</b> rim, <b>38</b> snare, <b>39</b> clap, <b>41</b>, <b>45</b> and <b>48</b> toms, <b>42</b> closed hi-hat, <b>46</b> open, <b>49</b> cymbal and <b>56</b> cowbell. So it plays from the MIDI editor, the step sequencers and the pads.</p>
   <h3>The patch</h3><ul><li><b>The name</b>, when pressed, opens the <b>factory patches</b>: nine kits —analog, boom, electro, lo-fi, trap, minimal, garage, glitch and industrial— from the same engine, with synthesised drums.</li><li><b>LOAD</b> opens a <code>.pd</code> of yours, with its abstractions if you choose them at the same time; it is saved in the project. The patch gets the notes with <code>[notein]</code> and sends the sound out through <code>[dac~ 1 2]</code>.</li><li><b>VIEW</b> opens it in a window, to see it and play its controls while it sounds, as in PdFX.</li><li>In DAWning for Mac, <b>EDIT</b> opens it in desktop Pd to change it while it plays, as in PdFX.</li><li>If Pd cannot create an object, the panel says which.</li></ul><h3>The macros and the output</h3><p>Up to <b>eight macros</b>, the ones the patch declares, as in PdFX: a comment <code>dw.pN Name min max unit curve default</code> and an <code>[r dw.pN]</code>. In the kits: kick pitch, decay and punch, snare pitch and decay, hi-hat decay and brightness, and tom pitch. <b>Volume</b>, the output, in dB.</p><h3>The drums, by name and apart</h3><p>The step sequencers, the MIDI editor and the <b>Drum Aux</b> see the eleven drums by name. Each drum in a kit comes out of its own Pd channel —<code>[dac~ 3]</code> the kick, <code>[dac~ 4]</code> the rim, and so on up to <code>[dac~ 13]</code>, in the order 36, 37, 38, 39, 41, 42, 45, 46, 48, 49, 56—: PdDrums adds them to the mix, except the one a Drum Aux takes, which goes to its track. A patch of yours that sends everything out of <code>[dac~ 1 2]</code> sounds the same, but does not split drums.</p>
   <div class="gnota">When a patch opens, Pd is set up on the audio thread: you may hear a short dropout at that moment. Notes are as precise as one Pd tick, 64 samples (1.3 ms at 48 kHz).</div>` },
'inst-ans58': { t: 'ANS58', busca: 'ans murzin scriabin plate mastic spectrogram paint scrape photoelectric photocells microtones 72 solaris artemiev tarkovsky glissando drone lfo matrix modulation',
    h: `<p><b>ANS58</b> is <b>Yevgeny Murzin</b>'s photoelectric synthesizer (1958), the <b>ANS</b>: it has no keyboard and no oscillators to adjust, it has a <b>plate</b> you paint. The horizontal axis is <b>time</b> and the vertical one, <b>pitch</b>; wherever something is painted a pure tone sounds, and the plate moves on. What you draw is a <b>spectrogram</b>, and what you hear is that spectrogram.</p>
   <p>The original's name is <b>Alexander Nikolayevich Scriabin</b>'s, whose initials it bears. It had five glass discs with 144 optical tracks each —<b>720 tones</b>, a sixth of a semitone apart, across ten octaves— and a glass plate covered with <b>black mastic</b> that never dried: the composer scraped it and, wherever mastic came off, that tone's light went through. <b>Eduard Artemyev</b> made much of the music for Tarkovsky's films with it, <i>Solaris</i> among them.</p>
   <h3>The plate</h3>
   <p>It is <b>720 rows</b> by <b>256 columns</b>. Each row is a tone: the bottom one is <b>C0</b>, 16.35 Hz, and each row is <b>1/72 of an octave</b> —16.7 cents— above the one before, so six rows make a semitone and the top one lies a sixth of a semitone below C10. Each cell has <b>sixteen levels</b>, from untouched mastic —silence— to scraped clean; in between, the tone sounds softer.</p>
   <p>The thumbnail in the <b>PLATE</b> section shows the whole plate and, while it sounds, a line for each voice reading it. <b>Click it and the editor opens</b>.</p>
   <h3>The editor</h3>
   <p>The plate full screen, with the octaves on the left and time along the top —in seconds, or in bars when it follows the tempo—, and a dashed line at the <b>Start</b>. Three tools:</p>
   <ul>
     <li><b>SCRAPE</b> <kbd>R</kbd> — removes mastic: lets the light through, and it sounds. It never lowers what was already scraped further.</li>
     <li><b>SMEAR</b> <kbd>U</kbd> — puts mastic back: silence.</li>
     <li><b>LINE</b> <kbd>L</kbd> — scrapes a straight stroke from where you press to where you let go. Slanted, it is a <b>glissando</b>.</li>
   </ul>
   <p><b>Width</b> is how many rows the brush paints; on screen it is a circle. <b>Intensity</b> is how much mastic it takes off, from 1 to 15. The <b>grid</b> paints FREE, in sixths of a semitone, or snaps the stroke to <b>SEMITONES</b> and draws their lines. <b>LISTEN</b> <kbd>Space</kbd> plays C4 —the plate as painted— while it is on, and what you paint with it on is heard as soon as the stroke is released. <b>UNDO</b> <kbd>⌘Z</kbd> removes the last stroke; <b>CLEAR ALL</b> covers the whole plate, and asks to be pressed twice. <b>CLOSE</b> <kbd>Esc</kbd> closes the editor.</p>
   <div class="gnota">Each stroke is saved when released, and goes into the project’s undo: with the editor closed, <kbd>⌘Z</kbd> takes them back one by one. Inside the editor, undo is its own.</div>
   <p>The <b>PLATES…</b> menu brings eight sample plates, to start scraping on top: <b>Solaris</b> —a low cluster that breathes, stray high glints and a slow glissando—; <b>Bells</b>, four strikes with the partials of a church bell; <b>Harmonic series</b>, the first sixteen harmonics of C2 held still, with the seventh and the eleventh where they really fall; <b>Microtonal choir</b>, a triad with each note in three adjacent rows beating against each other; <b>Shepard</b>, glissandos an octave apart that in LOOP rise without ever ending; <b>Three-quarter-tone scale</b>, sixteen notes rising in three quarters of a tone; <b>Wind</b>, loose soft cells in a band that sways; and <b>Pulses</b>, thin bars that, to tempo, are a rhythm. Choosing one replaces the whole plate and undoes like a stroke.</p>
   <p><b>IMAGE…</b> reads a photo or a drawing as a plate —dropping the file on the editor or pasting it with <kbd>⌘V</kbd> works too—: light areas let the light through and sound, dark ones are mastic. The image is stretched across the whole width of the plate and, vertically, between the two octaves of the bar that appears: <b>Low</b> is its bottom edge and <b>High</b> its top one. Brightness is auto-levelled, so a dull photo works as well as a punchy one, and <b>Threshold</b> sends to the mastic whatever falls short of it: raised, a photo is left with its outlines and stops being noise. <b>INVERT</b> makes the dark sound, for an ink drawing on paper. While the bar is open, the plate looks and sounds as it would end up, but it cannot be painted; <b>ACCEPT</b> (<kbd>⏎</kbd>) keeps it, with its undo, and <b>CANCEL</b> (<kbd>Esc</kbd>) goes back to the plate from before.</p>
   <div class="gnota">A photo lights up thousands of cells and the voice plays the 256 brightest at each moment: it sounds dense, like a texture. Clean lines on a plain background —a drawing, a graphic score, a spectrogram— are what come out as tones.</div>
   <h3>How it is read</h3>
   <p><b>Each note reads the plate.</b> When pressed, the plate starts moving from the <b>Start</b>, transposed: <b>C4 sounds as painted</b> and every semitone above raises the whole plate a semitone. There are <b>four voices</b>, each with its own reading, so a chord reads the plate four times at once at four pitches, and a note that comes later starts it from the beginning.</p>
   <ul>
     <li><b>Plate tempo</b> — <b>FREE</b> lasts what the <b>Duration</b> says, from 0.2 to 60 seconds; <b>TO TEMPO</b> lasts a number of 4/4 <b>bars</b>, from a quarter to sixteen, and follows the project tempo.</li>
     <li><b>Reading</b> — <b>ONCE</b> reaches the end and fades out, even with the key still held; <b>LOOP</b> goes back to the Start; <b>BACK AND FORTH</b> turns around and reads it backwards, and so on without stopping.</li>
     <li><b>Start</b> — where it begins, and where the loop returns to.</li>
   </ul>
   <p><b>TONE</b> holds the <b>Octave</b>, the <b>Fine</b> tuning and the <b>Brightness</b>, which tilts the whole plate: in decibels per octave around 1 kHz, towards the highs or towards the lows. <b>ENVELOPE</b> is each voice’s: <b>Attack</b> on pressing, <b>Release</b> on letting go —or when the plate runs out in ONCE— and <b>Vel. sens.</b>, how much velocity rules.</p>
   <h3>The photocells</h3>
   <p>In front of the original’s plate there were <b>twenty photocells</b>, each with its amplifier and its filter. Here they are twenty <b>sliders</b> of half an octave each, from C0 to C10, with the note each one starts at written below it: lowering one switches off that stripe of the spectrum in everything that sounds. They are the instrument’s equaliser, and they draw its shape.</p>
   <p>They fall into two alternating families: those starting on <b>C</b> and those starting on <b>F#</b>. The two sliders at the end, <b>C ±</b> and <b>F# ±</b>, are their <b>macros</b>: they add the same amount, in slider travel, to every slider of their family at once —each from wherever it is—, so the shapes are kept until one reaches the top or zero, and a band that is off comes on too. Both families are also <b>destinations</b> in the matrix, with the same offset: one LFO on the C ones and another, in opposite phase, on the F# ones make the timbre ripple by half octaves. The <b>die</b> rolls all twenty and leaves the macros as they were.</p>
   <h3>Three LFOs and a modulation matrix</h3>
   <p>Those of <b>Raids</b>: the same shapes, the same sync —free in hertz or tied to the bar— and eight slots with a source, a destination and a bipolar amount. The <b>sources</b> are the three LFOs, the <b>envelope</b>, <b>velocity</b>, the <b>note</b> and the <b>position</b> of the reading —from 0 at the start of the plate to 1 at the end—, which makes the plate its own envelope. The <b>destinations</b>: <b>pitch</b>, two octaves up and down; the <b>reading speed</b>, multiplied or divided by four —a slow LFO there makes the plate speed up and slow down, like the original’s crank—; the <b>Start</b>, in control travel; <b>brightness</b>; <b>attack</b> and <b>release</b>; the <b>C photocells</b> and the <b>F# ones</b>; the <b>volume</b>; and each LFO’s rate.</p>
   <div class="gnota">Each slot also has a <b>multiplier</b>, the small drop-down after the destination: it reads its LFO at <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> or <b>×8</b> of its rate. The slot follows the LFO's phase, so it never drifts from it or from the tempo, and with the random shape it draws a new value on each of its own steps. It only counts with an LFO as the source; with any other, the drop-down hides. It is the same as <b>Raids</b>', where it is told in full.</div>
   <h3>How many tones at once</h3>
   <p>An ordinary plate is lines and smudges: tens of tones at once, not hundreds, and each one costs. Even so there is a <b>cap of 256 tones per voice</b>: if a column has more, the most scraped ones sound; and if they are all scraped alike —a whole smudge—, one in every few, spread across the smudge.</p>
   <div class="gnota">And a <b>level by energy</b>: when the sum of a voice’s tones goes above the level of a single tone scraped clean, it is lowered so it does not. A single tone sounds at its own level; a smudge of a hundred sounds as loud as a line, not a hundred times louder. What is soft is never raised: the rule only lowers.</div>
   <div class="gaviso gnota">What is not like the original. In the ANS the 720 tones were <b>fixed</b> on the discs and there were no notes: a plate always sounded at the same pitch. Here the note <b>transposes</b> it, and four voices read it at once. Its photocells read <b>stripes of the plate</b>; here the twenty bands filter <b>pitches</b>, so when a note transposes, its timbre goes through other bands. And the original’s plate was moved by hand or by a variable-speed motor; here it lasts what its Duration or its bars say, and what moves it is the matrix.</div>`,
    notas: {
      placa: 'The painted plate. It is edited in its window, by clicking the thumbnail.',
      sinc: 'FREE lasts what the Duration says; TO TEMPO, a number of 4/4 bars that follow the project tempo.',
      dur: 'How long the whole plate takes to go by, in seconds, when FREE.',
      comp: 'How long the plate lasts TO TEMPO: from a quarter of a bar to sixteen bars.',
      lect: 'ONCE reaches the end and fades out; LOOP goes back to the Start; BACK AND FORTH turns around and reads it backwards.',
      ini: 'Where the plate starts being read when a note is pressed, and where the loop returns to.',
      oct: 'Octave of the whole plate.',
      fin: 'Fine tuning, in hundredths of a semitone.',
      bri: 'Tilts the whole plate: decibels per octave around 1 kHz, towards the highs or towards the lows.',
      atk: 'How long each voice takes to rise on pressing, in seconds.',
      rel: 'How long each voice takes to fall silent on release —or when the plate runs out in ONCE—, in seconds to −60 dB.',
      vsens: 'How much velocity rules the voice’s volume. At 0, they all sound the same.',
      mC: 'Macro of the C photocells: adds the same to all of them, in slider travel. One that is off comes on too.',
      mF: 'Macro of the F# photocells: adds the same to all of them, in slider travel. One that is off comes on too.',
      ...ansNotasGuia(true),
      vol: 'Output volume of the instrument.'
    } },

  'inst-mixtronium': { t: 'Mixtronium', busca: 'subharmonics subharmonic trautonium mixtur trautonium oskar sala trautwein mixture divisor formants schlagwerk manual pressure aftertouch portamento lfo matrix modulation the birds hitchcock subharmonicon',
    h: `<p><b>Mixtronium</b> is a <b>subharmonic</b> synthesizer in the manner of <b>Oskar Sala</b>'s <b>Mixtur-Trautonium</b>. A main oscillator plays the note and four <b>dividers</b> draw another four from it <b>below</b> —half its frequency, a third, a quarter…—, which are mixed, go through four <b>formant filters</b> and can be struck by the <b>Schlagwerk</b>. It is one manual and one voice, like the instrument it comes from: it is played note by note, sliding.</p>
   <p><b>Friedrich Trautwein</b> built the <b>Trautonium</b> in 1930, and it had no keyboard: pitch came from the point where the finger pressed a wire stretched over a metal plate, and volume from how hard it pressed. Sala played it all his life and kept adding what gives this one its name: the subharmonic <b>mixtures</b>, the formants and the Schlagwerk. With it he made, among other things, the birds in Hitchcock's <i>The Birds</i>.</p>
   <h3>The subharmonics</h3>
   <p>A note's <b>harmonics</b> lie above it —2, 3, 4 times its frequency— and its <b>subharmonics</b> below: f/2, f/3, f/4, f/5… It is the same series turned upside down, and that is why it sounds upside down: where harmonics 4, 5 and 6 make a major chord, subharmonics 4, 5 and 6 make a <b>minor</b> one. That is where the instrument's colour comes from, dark and organ-like, which no filter can draw from an ordinary oscillator, because what lies below the fundamental is not in its spectrum.</p>
   <p>Each subharmonic comes from a <b>divider</b>: it counts the turns of the main oscillator and makes one turn of its own every <i>n</i>. It is not a separately tuned oscillator, so it <b>never drifts out of tune</b>, not in a portamento, not in the vibrato: its edges always land on edges of the main one, as in the machine. They are all <b>sawtooths</b>, with every harmonic, even and odd; mixed, the harmonics of one land on those of another and the whole sounds like a single note with body, not like a chord.</p>
   <h3>Three mixtures</h3>
   <p>A <b>mixture</b> is a combination of four divisors, from <b>f/1</b> to <b>f/24</b>. There are three, <b>I</b>, <b>II</b> and <b>III</b>, and you move between them with the section's switch, which does what Sala's pedal did: change register without lifting the finger. The four <b>Div.</b> controls are those of the mixture in use: you edit the one you are hearing. The <b>levels</b> —of the <b>Main</b> one and of subharmonics <b>A</b> to <b>D</b>— are shared by all three, and under the main one sits the <b>Noise</b>, which is added to the mix before the formants.</p>
   <p>The factory three are <b>I</b>, 2-3-4-5, the minor triad below; <b>II</b>, 3-5-7-9, odd only and hollower; and <b>III</b>, 4-5-6-8, the densest. The switch is automated like any control: changing mixture in the middle of a phrase is a gesture of the instrument, and on the change each subharmonic carries on from where it was instead of starting again, so it does not click.</p>
    <p>The section’s <b>die</b> rolls the mixture in use —the other two stay as they were—: four different divisors between <b>f/2</b> and <b>f/16</b>, in order, and the levels of the four subharmonics. It leaves the <b>main</b> tone and the <b>noise</b> alone. Below f/16 what comes out is no longer a note but a drone; to go down to f/24 there are the controls.</p>
   <h3>The formants</h3>
   <p>Four filters in parallel, each a <b>band-pass</b> with its <b>frequency</b>, its <b>resonance</b> and its <b>level</b>, followed by a saturation and a low-pass that smooths it, which is how the original's were built. <b>Direct</b>, in the OUTPUT section next to the Volume, is what goes through unfiltered. Two or three narrow formants at the frequencies of a vowel make the mix <b>speak</b>; very resonant and with noise, they whistle.</p>
   <div class="gnota">Above <b>100 %</b> a formant's level <b>saturates</b>: it rises less and less and gets dirty. Sala used it that way, on purpose, to get distortion out of a filter; so can you here, and that is why the control goes up to 400.</div>
    <p>The formants’ <b>die</b> rolls the four <b>frequencies</b> —spread on a logarithmic scale and ordered from low to high, like those of a vowel—, their <b>resonances</b> and their <b>levels</b>. The levels only up to <b>100 %</b>: saturation is chosen, not rolled.</p>
   <h3>The Schlagwerk</h3>
   <p>Sala's «percussion mechanism»: two <b>A/R</b> generators —attack and decay, no sustain— that strike the sound, each in its own section, <b>SCHLAGWERK I</b> and <b>SCHLAGWERK II</b>. The first switch chooses the mode: in <b>OFF</b>, as they come, they do nothing and the section shows only the switch; in <b>TRIGGER</b> they fire with each note; in <b>FREE</b> they fire by themselves, at their <b>Freq.</b> —the only mode in which that control appears—, and the instrument pulses even while the note stands still; the pulse starts with a note that begins from silence, so the first hit lands with it. The second switch chooses the <b>destination</b>: the whole <b>VOLUME</b>, only the <b>MAIN</b> tone, only the <b>SUBHARMONICS</b> —the main one holds and what lies below it pulses, which is the instrument's most characteristic sound— or the <b>FORMANTS</b>, which rise by up to two octaves with each hit. <b>Attack</b> and <b>Decay</b> are its two times, and the <b>Amount</b> says how hard it strikes: at 100 % the destination goes silent between hits.</p>
   <h3>Three LFOs and a modulation matrix</h3>
   <p>The same as in <b>Raids</b> and <b>HarmOSC</b>, on purpose: the same shapes —sine, triangle, saw, square and sample and hold—, the same sync, <b>free in hertz</b> or <b>tied to the bar</b> from four bars to 1/32, and the same way of reading them. The matrix has <b>eight slots</b> in a block of two columns, each with a source, a destination and a bipolar amount; several slots to the same destination add up.</p>
   <div class="gnota">Each slot also has a <b>multiplier</b>, the small drop-down after the destination: it reads its LFO at <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> or <b>×8</b> of its rate. The slot follows the LFO's phase, so it never drifts from it or from the tempo, and with the random shape it draws a new value on each of its own steps. It only counts with an LFO as the source; with any other, the drop-down hides. It is the same as <b>Raids</b>', where it is told in full.</div>
   <p>The <b>sources</b> are the three LFOs, <b>pressure</b> —the key’s, the one that rules the volume—, <b>velocity</b>, the <b>note</b> and the two <b>Schlagwerk</b>: besides striking their own destination, each one can strike any other from here. The <b>destinations</b> are grouped like the panel’s sections: pitch and vibrato; the levels of the main tone, of the four subharmonics and of the noise, and the <b>mixture</b>; the frequency of each formant, of all four at once and the direct signal; the rate of each LFO; and the volume.</p>
   <div class="gnota">Amounts are measured in <b>control travel</b>: at 1, a level goes from end to end and a formant from 80 Hz to 8 kHz. <b>Pitch</b> moves two octaves up and down, <b>vibrato</b> adds up to a hundred cents, <b>volume</b> multiplies between zero and two and an <b>LFO</b>’s rate is multiplied or divided by four. The <b>mixture</b> sweeps all three at an amount of 1: a square LFO to that destination is Sala’s foot changing register by itself.</div>
   <h3>The manual: the pressure and the portamento</h3>
   <p>One voice. The note that sounds is the <b>last</b> one you press, and when you let it go it returns to whichever was still held, sliding, like a finger lifting off the wire with another one resting on it. <b>Glide</b> is the time of the slide: in <b>LEGATO</b> it only slides when one note overlaps another —playing detached jumps, playing legato drags—; in <b>ALWAYS</b> it also slides between separate notes. <b>Release</b> is how long it takes to fall silent when the finger lifts.</p>
   <p><b>Octave</b> and <b>Fine</b> transpose the main oscillator, and with it everything divided from it. <b>Vibrato</b> is the vibrato depth, in cents —at 0 there is none—, and <b>Vibrato rate</b> its speed in hertz.</p>
   <p>With a keyboard, <b>velocity</b> acts as the initial pressure and <b>channel pressure</b> —aftertouch— follows it while you hold the key, which is as close as one can get to the finger on the wire. <b>Pressure sens.</b> says how much it rules: at 0 every note sounds the same. In the MIDI editor lanes, <b>expression</b> (CC11) scales the volume, <b>modulation</b> (CC1) adds up to half a semitone of vibrato and the <b>pitch bend</b> bends two semitones up and down.</p>
   <div class="gaviso gnota">What is not like the original. The Mixtur-Trautonium had <b>two manuals</b>, each with its mixtures, and <b>eight</b> formants; this one has one and four. Its main oscillator ran from about 400 Hz to 4 kHz and the subharmonics went down from there; here the main one plays the note you ask for, in any octave. And the keyboard's <b>aftertouch</b> —like the pitch bend, CC1 and CC11 coming from it— sounds but is <b>not recorded</b> into a clip: the notes are recorded. To write down the expression of a phrase there are the CC11 and pitch bend lanes of the MIDI editor.</div>`,
    notas: {
      oct: 'Octave of the main oscillator, and with it of everything divided from it.',
      fin: 'Fine tuning, in hundredths of a semitone.',
      psens: 'How much pressure —velocity or aftertouch— rules the volume. At 0, every note sounds the same.',
      pmod: 'LEGATO slides only when one note overlaps another; ALWAYS also slides between detached notes.',
      port: 'Time of the slide from one note to the next, in seconds.',
      rel: 'How long it takes to fall silent on release, in seconds to −60 dB.',
      vibP: 'Vibrato depth, in hundredths of a semitone. Modulation (CC1) adds up to 50.',
      vibF: 'Vibrato rate, in hertz.',
      mix: 'Which mixture sounds: I, II or III. The Div. controls are those of the one in use. It acts as the pedal: you change it without lifting the finger.',
      ...mxNotasGuia(true),
      nP: 'Level of the main oscillator, the one that plays the note.',
      n1: 'Level of subharmonic A. Its divisor is Div. A of the mixture in use.',
      n2: 'Level of subharmonic B.',
      n3: 'Level of subharmonic C.',
      n4: 'Level of subharmonic D.',
      ruido: 'White noise added to the mix before the formants.',
      ff1: 'Centre frequency of formant 1.', fq1: 'Resonance of formant 1: more, narrower.', fn1: 'Level of formant 1. Above 100 % it saturates.',
      ff2: 'Centre frequency of formant 2.', fq2: 'Resonance of formant 2.', fn2: 'Level of formant 2. Above 100 % it saturates.',
      ff3: 'Centre frequency of formant 3.', fq3: 'Resonance of formant 3.', fn3: 'Level of formant 3. Above 100 % it saturates.',
      ff4: 'Centre frequency of formant 4.', fq4: 'Resonance of formant 4.', fn4: 'Level of formant 4. Above 100 % it saturates.',
      dir: 'What goes through unfiltered, alongside the four formants.',
      vol: 'Output volume of the instrument.'
    } },

  'inst-texcel': { t: 'Texcel', busca: 'additive resynthesis resynthesizer technos acxel grapher harmonics draw pointer fft sample analysis spectrum stretch inharmonic bell piano even odd sweep focus glide portamento lfo matrix modulation',
    h: `<p><b>Texcel</b> is an <b>additive resynthesizer</b> in the manner of the <b>Technos Acxel</b> (Quebec, 1987): each note is a sum of <b>32 sines</b> —its harmonics—, each with its own level and envelope, and the sound is drawn harmonic by harmonic on the <b>Grapher</b>, a grid of lights you paint with the pointer. And, like the Acxel, it can start from a <b>sample</b>: it analyses it and leaves drawn what it has found.</p>
   <h3>The Grapher</h3>
   <p>Thirty-two columns, one per harmonic —the fundamental on the left—, and three pages: <b>LEVEL</b>, from −48 dB to 0 —dragging down to the floor of the grid switches the harmonic off—; <b>ATTACK</b>, how long it takes to rise, from 1 ms to 2 s; and <b>DECAY</b>, how long it takes to fall 40 dB towards the Sustain, from 20 ms to 20 s. All three scales follow what you hear —decibels, and times on a logarithmic scale—, so half the grid is half the travel.</p>
   <p>You paint by dragging, and the stroke fills every column it crosses even if the pointer moves fast. Below it you read the harmonic under the pointer and its value. <b>Double-click</b> takes the page back to the factory one.</p>
   <p>The <b>Template</b> drop-down fills all three pages at once: <b>Saw</b>, <b>Square</b>, <b>Triangle</b>, <b>Organ</b> —the seven drawbars of a tonewheel organ that land on harmonics— and <b>Plucked</b> —a string plucked at a seventh of its length, with the highs dying first—. They are starting points to draw over.</p>
   <div class="gnota">What makes additive synthesis sound alive is not the spectrum but how it changes: on almost any acoustic instrument the high harmonics die before the low ones. That is the DECAY page drawn as a downward ramp.</div>
   <h3>Resynthesis</h3>
   <p>Drop a sample into the <b>RESYNTHESIS</b> box —from the browser or from the desktop— or open it with <b>Open…</b>. Any file DAWning opens will do, <b>AIFF</b> and AIFC included. Texcel finds its fundamental, measures where its harmonics really fall and follows each of them through time: that is where the three pages and the <b>Stretch</b> come from. Below it you read which sample it came from and what note it was on; as soon as it is retouched with the pointer or a template is chosen, it reads <b>Drawn by hand</b>. The sample is not kept: what stays is the drawing, which plays on any note and can be retouched with the pointer. Undo takes you back to the previous drawing.</p>
   <div class="gnota">It works on sounds that have a pitch —a string, a piano, a brass, a bell, a held voice—. A noise or a drum has no harmonic series to find: Texcel says it cannot find a fundamental and leaves the drawing as it was. It looks at the first eight seconds; more does not change the drawing.</div>
   <h3>Pitch</h3>
   <p><b>Octave</b> and <b>Fine</b> transpose. <b>Stretch</b> pulls the high harmonics away from the exact series the way a stiff string does —harmonic n sounds at n·f·√(1 + B·n²)—: a little, and it is a piano; halfway, a bell. In the last third of its travel it <b>takes off</b>: fully up, the tenth harmonic sounds 24.5 times above the fundamental instead of 10, and what comes out is a gong or a piece of metal. At zero the series is exact.</p>
   <p><b>Glide</b> slides each new note from the last one played to its own, in the time it is set to, straight in semitones. It is polyphonic: in a chord, every voice starts from the same previous note. At zero there is no slide.</p>
   <h3>Even, odd and sweep</h3>
   <p>Three controls, on the second row of <b>PITCH</b>, that <b>excite harmonics</b> on top of the drawing, without touching the Grapher. <b>Even</b> raises or lowers all the even harmonics at once —2, 4… 32— and <b>Odd</b> all the odd ones —the fundamental, the 3rd, the 5th…—, from −24 to +24 dB. The control is bipolar: at rest it points up and changes nothing; to the left it lowers, to the right it raises. And it is <b>compensated</b>: it changes the colour, not the volume. Whatever goes up or down is balanced against the rest so that the loudness —measured the way LoudIX measures it— stays where it was. Lowering the even ones gives the hollow colour of a clarinet; lowering the odd ones leaves the octave above, like an open pipe.</p>
   <p><b>Sweep</b> is a spotlight that travels along the series. At the centre it does not exist. Turned right it appears and moves towards the high harmonics; turned left, towards the low ones; and the further it is turned, the further it goes and the more it lifts what it lights, up to +12 dB at the centre of the spotlight. Fully right the spotlight sits on harmonic 32; fully left, on the fundamental.</p>
   <div class="gnota">The spotlight is a bell measured in octaves of the series, not in harmonic numbers: that way it takes up as much room in the lows as in the highs. By number, harmonics 16 to 32 all sit in the last octave, and a spotlight counted one by one would swallow them whole.</div>
   <h3>Envelope and velocity</h3>
   <p><b>Sustain</b> is where each harmonic falls to while the key is held, in proportion to its level; at zero everything dies by itself, like a string. <b>Release</b> is how long it takes to fall 40 dB when the key is let go; it comes set to 0.1 s. <b>Vel. sens.</b> is how much velocity rules the volume, and <b>Vel. brightness</b> how much playing softly also dims the high harmonics, which is what a real instrument does.</p>
   <p><b>Attack sweep</b> and <b>Decay sweep</b> are the same spotlight as the Sweep, but on the times: they lengthen the attacks —or the decays— of the harmonics they light by taking them towards the top of their page —2 s for the attack, 20 s for the decay—, and leave the rest as they are. The further they are turned, the further the spotlight goes and the closer the times at its centre get to the top: fully turned, they reach it. That is why they are heard even when the drawing is a 4 ms attack. To the right, the highs come in more slowly —or last longer—; to the left, the lows. At the centre they do nothing. They sit under the envelope because they move the Grapher’s ATTACK and DECAY pages without redrawing them.</p>
   <p><b>Width</b>, in <b>OUTPUT</b> under the Volume, opens the sound in stereo by splitting the series: the odd harmonics —the fundamental, the 3rd, the 5th…— move to the left and the even ones —2, 4… 32— to the right, the more the higher it goes. At zero everything comes out of the centre; at full, each half comes out only on its own side, the fundamental included: on a low sound that leaves the bass on the left. The volume does not change as it opens; summed to mono, at full it drops about 3 dB.</p>
   <h3>Three LFOs and a modulation matrix</h3>
   <p>The same LFOs as HarmOSC and Raids, and the same eight-slot matrix in two columns: shape —sine, triangle, saw, square and sample-and-hold random—, rate free in hertz or synced to a bar division, and in each slot a source, a destination and a bipolar amount. Several slots on the same destination add up.</p>
   <div class="gnota">Each slot also has a <b>multiplier</b>, the small drop-down after the destination: it reads its LFO at <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> or <b>×8</b> of its rate. The slot follows the LFO's phase, so it never drifts from it or from the tempo, and with the random shape it draws a new value on each of its own steps. It only counts with an LFO as the source; with any other, the drop-down hides. It is the same as <b>Raids</b>', where it is told in full.</div>
   <p>The <b>sources</b> are the three LFOs, the voice’s <b>Envelope</b> —that of all its harmonics together, weighted by how loud each one is—, <b>Velocity</b> and <b>Note</b>. The <b>destinations</b> are grouped like the panel: pitch, stretch, sweep, even and odd; the two time sweeps and the sustain; each LFO’s rate; width and volume.</p>
   <div class="gnota">This is how the amounts read: on <b>pitch</b>, 1 is two octaves, so a one-semitone vibrato is 1/24; on <b>even</b> and <b>odd</b>, 1 is 24 dB; on the <b>sweeps</b>, 1 is half the control’s travel; on an <b>LFO rate</b>, 1 multiplies or divides it by four. The rest is added to its control and clipped at its limits.</div>
   <div class="gnota">A slow LFO on the <b>Sweep</b> makes the brightness wander along the series without touching the volume; the <b>Envelope</b> on the sweep with a negative amount makes the note darken as it dies away; and <b>Note</b> on <b>Width</b> opens the highs and leaves the lows in the centre.</div>
   <div class="gnota">Eight voices of 32 harmonics: 256 sines, the stock Acxel's. A harmonic that would land above half the sample rate fades out before it gets there, so high notes stay clean. Neither a vibrato nor a stolen voice clicks. The <b>Attack sweep</b> is read when each note starts: moving it changes the notes to come, not the one already attacking.</div>`,
    notas: {
      graf: 'The Grapher is not a control: it is the three pages —level, attack and decay— of the 32 harmonics, and they are drawn in the panel itself.',
      oct: 'Transposition in octaves.',
      fin: 'Fine tuning in cents.',
      est: 'Stiff-string inharmonicity: pulls the high harmonics upwards. At zero the series is exact; a little is a piano, halfway a bell, and in the last third it takes off towards a gong.',
      gl: 'Glide: each new note slides from the last one played to its own, in this time. Polyphonic. At zero, no slide.',
      par: 'Raises or lowers all the even harmonics —2, 4… 32— on top of the drawing, compensated: it changes the colour, not the volume. At zero it changes nothing.',
      imp: 'Raises or lowers all the odd harmonics —the fundamental, 3, 5…— on top of the drawing, compensated: it changes the colour, not the volume. At zero it changes nothing.',
      bar: 'A spotlight that travels along the series and lifts what it lights by up to +12 dB: right for the highs, left for the lows. At the centre it does nothing.',
      batk: 'The same spotlight on the attacks: it takes them towards 2 s on the harmonics it lights; fully turned, the centre of the spotlight gets there. At the centre it does nothing.',
      bcai: 'The same spotlight on the decays: it takes them towards 20 s on the harmonics it lights; fully turned, the centre of the spotlight gets there. At the centre it does nothing.',
      sus: 'The level each harmonic falls to while the key is held, in proportion to its own. At zero the note dies by itself.',
      rel: 'How long the note takes to fall 40 dB when the key is let go.',
      vsens: 'How much velocity rules the volume. At zero every note sounds equally loud.',
      vbri: 'How much low velocity dims the high harmonics: at full velocity nothing changes.',
      anch: 'Opens the series in stereo: odd harmonics to the left and even ones to the right. At zero, mono; at full, each half only on its own side.',
      l1s: 'LFO 1 shape.',
      l1sy: 'LFO 1 sync: free in hertz or tied to a bar division.',
      l1r: 'LFO 1 rate in hertz, when free.',
      l1dv: 'LFO 1 bar division when synced.',
      l2s: 'LFO 2 shape.',
      l2sy: 'LFO 2 sync: free in hertz or tied to a bar division.',
      l2r: 'LFO 2 rate in hertz, when free.',
      l2dv: 'LFO 2 bar division when synced.',
      l3s: 'LFO 3 shape.',
      l3sy: 'LFO 3 sync: free in hertz or tied to a bar division.',
      l3r: 'LFO 3 rate in hertz, when free.',
      l3dv: 'LFO 3 bar division when synced.',
      m1s: 'Source of matrix slot 1.', m1d: 'Destination of slot 1.', m1a: 'Amount of slot 1, bipolar.', m1x: 'Multiplier of slot 1: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m2s: 'Source of matrix slot 2.', m2d: 'Destination of slot 2.', m2a: 'Amount of slot 2, bipolar.', m2x: 'Multiplier of slot 2: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m3s: 'Source of matrix slot 3.', m3d: 'Destination of slot 3.', m3a: 'Amount of slot 3, bipolar.', m3x: 'Multiplier of slot 3: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m4s: 'Source of matrix slot 4.', m4d: 'Destination of slot 4.', m4a: 'Amount of slot 4, bipolar.', m4x: 'Multiplier of slot 4: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m5s: 'Source of matrix slot 5.', m5d: 'Destination of slot 5.', m5a: 'Amount of slot 5, bipolar.', m5x: 'Multiplier of slot 5: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m6s: 'Source of matrix slot 6.', m6d: 'Destination of slot 6.', m6a: 'Amount of slot 6, bipolar.', m6x: 'Multiplier of slot 6: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m7s: 'Source of matrix slot 7.', m7d: 'Destination of slot 7.', m7a: 'Amount of slot 7, bipolar.', m7x: 'Multiplier of slot 7: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m8s: 'Source of matrix slot 8.', m8d: 'Destination of slot 8.', m8a: 'Amount of slot 8, bipolar.', m8x: 'Multiplier of slot 8: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      vol: 'The instrument’s overall volume.'
    } },

  'inst-harmosc': { t: 'HarmOSC', busca: 'additive harmonic verbos lowpass gate vactrol buchla 292 sine partials morph saw sawtooth square pulse triangle',
    h: `<p><b>Additive</b> synthesis: the fundamental and seven harmonics, each with its own level, summed and passed through a <b>Lowpass Gate</b>. Inspired by the <b>Verbos Electronics Harmonic Oscillator</b>. It is the instrument for sweet bells, organ timbres that breathe and wooden percussion — everything built by <em>putting</em> partials in rather than taking them out with a filter.</p>
   <h3>Morph: from sine to pulse</h3>
   <p>The <b>Morph</b> control, the first in SPECTRUM, chooses the waveform of the eight partials: <b>sine</b>, <b>triangle</b>, <b>saw</b>, <b>square</b> and <b>pulse</b>, one every 25 %, each melting into the next. It is Raids' MORPH model applied to each partial, and the control shows the shape's name when it sits exactly on one.</p>
   <p>At <b>zero</b> the eight partials are pure sines, and then the instrument is <b>alias-free by construction</b>: a sum of sines at whole multiples of the fundamental generates nothing that is not written down, so it is enough to stop summing the partial that goes past half the sample rate. With any other shape, each partial brings <b>its own series of harmonics</b>: that is what gives a real saw or square, and also what can make a very high note get a little dirty up top. The shapes carry band correction —the same as Raids'— and what is left is small, but it is not zero as it is with sines.</p>
   <div class="gnota">For a <b>real saw</b>, leave the <b>fundamental alone</b> and Morph on <b>SAW</b>, at 50 %. With all eight sliders up, each partial adds its own saw an octave, a fifth or a third higher, and the result is a denser timbre than a classic oscillator's.</div>
   <div class="gnota">The five shapes sound at the <b>same level</b>: they are matched to the sine's, so moving Morph changes the timbre and not the volume. What does rise towards the pulse is the <b>peak</b>: eight narrow pulses line up more than eight sines.</div>
   <div class="gnota">The last stretch, from square to pulse, <b>narrows</b> the pulse from 50 to 10 %. And with shapes that bring their own harmonics, <b>Even/Odd</b> and the <b>focus</b> still act on the eight partials, not on each harmonic: a partial on saw brings its even harmonics even if the balance counts it as odd.</div>
   <div class="gnota">The eight partials do not start at the same phase: their phases are <b>spread out</b>. If they started together they would all sum their maximum at the same instant and the wave would turn into an impulse, which sounds like a buzz and eats the master's headroom. Spread out, the peak comes down a lot without touching the spectrum.</div>
   <h3>Sweep and focus</h3>
   <p>The eight <b>sliders</b> are the base patch — set in a column they draw the spectrum by themselves, just like the Verbos faders. Above them, <b>Sweep</b> and <b>Focus</b> travel the spectrum without touching them: the focus opens a window around the partial the sweep marks and attenuates the rest. It is the gesture that makes the Verbos famous, and here it can be <b>automated or modulated with a single lane</b> instead of moving eight.</p>
   <div class="gnota">With <b>Focus at zero the sweep does absolutely nothing</b> — the weights are the sliders as they are, bit for bit. It is the house rule: inserting something and touching nothing does not change the sound.</div>
   <div class="gaviso gnota">The <b>focus bites</b>: at half travel it leaves the farthest partial <b>17.1 dB</b> below the peak, and at the maximum the neighbour sits at <b>13.8</b> — a focus, not an isolator.</div>
   <h3>Even and odd</h3>
   <p><b>Even/Odd</b> is a balance: turned right it attenuates the even harmonics and, fully right, leaves only the odd ones; turned left, the other way round. Odd only sounds like wood —clarinet, stopped pipe—; even only, like metal. At the centre it does nothing.</p>
   <div class="gnota">The <b>fundamental never enters the balance</b>, wherever the control sits. On the Verbos it comes out of its own connector, apart from the evens and the odds, and that is respected here: the note you play is still there at both ends of the travel.</div>
   <h3>The Lowpass Gate</h3>
   <p>It is not a filter with an envelope, and that difference is half the instrument. A <b>vactrol</b> is a bulb stuck to a photoresistor: it <b>rises quickly, falls slowly</b>, falls more slowly the more closed it is —hence the long tail— and <b>more slowly still the longer it has been open</b>. That last part is the <b>memory</b>, and it is what makes two identical notes not die away the same depending on what happened before.</p>
   <ul>
     <li><b>Model</b> — what sits behind the vactrol. <b>VACTROL</b> is a clean lowpass and a VCA, both driven by the vactrol. <b>292</b> is the circuit of Buchla's lowpass gate: a single resistance, the photoresistor's, moves cutoff and gain together, The strike comes out more open and holds for a moment before closing; then the cutoff runs down through the harmonics and the note dies darkening until only the fundamental is left. On <b>FILTER</b> it also carries the 292's resonance, the instrument's woody knock.</li>
     <li><b>Mode</b> — <b>BOTH</b> is the classic: the vactrol closes volume and brightness at the same time, so quiet notes also sound darker, as on a real instrument. <b>VCA</b> leaves the filter out. <b>FILTER</b> leaves the volume out and only the brightness moves.</li>
     <li><b>Trigger</b> — on <b>GATE</b> the note keeps the vactrol lit while it is held. On <b>PULSE</b> it gets a short knock and from then on falls by itself: the note's length stops mattering, which is how a Buchla is played.</li>
     <li><b>Hit</b> is how long it takes to open; <b>Decay</b>, how long it takes to close; <b>Brightness</b>, how far the filter reaches with the vactrol fully open; and <b>Memory</b>, how much the history weighs.</li>
   </ul>
   <div class="gnota">Measured with Decay at 0.6 s and Memory at 60 %: a 50 ms note falls to a tenth in <b>0.96 s</b> and a two-second one takes <b>1.54 s</b>, with the same settings. With Memory at zero both take the same, <b>0.60 s</b> — the control does what it says. And the stretch from 0.5 to 0.1 takes longer than the one from 1 to 0.5 (<b>1.20 s</b> against <b>0.35</b>): the tail lengthens as it falls, which is what distinguishes a vactrol from an exponential envelope.</div>
   <div class="gnota">The <b>Decay</b> control marks the seconds it really takes to fall to 10 %, not a time constant. With the vactrol's stretching tail, reaching 10 % takes 5.39 time constants and not 2.3: a control in time constants would fall short by more than double.</div>
   <div class="gaviso gnota">In <b>FILTER</b> mode there is a deviation from the original. On a real 292, with the VCA out, the signal passes at full level and only the vactrol filters it — with a keyboard that is a hum that never stops. Here the note carries a separate short gate, of 5 and 60 ms, which is the minimum deviation needed for it to end. The other two modes do not use it.</div>
   <h3>Pitch and voices</h3>
   <p>In <b>PITCH</b>, <b>Octave</b> and <b>Fine</b> transpose and <b>Glide</b> slides each new note from the last one played to its own, in the time it is set to and straight in semitones; at zero it does not slide. The switch in <b>OUTPUT</b>, below the <b>Volume</b>, chooses the voices: <b>POLY</b>, up to eight, for chords; or <b>MONO</b>, a single one, for lines: releasing a note while another is still held goes back to that one, gliding if there is Glide.</p>
   <h3>Three LFOs and a modulation matrix</h3>
   <p>The same as Raids', on purpose: same shapes, same tempo sync, same controls and the same way of reading, so that whoever can use one can use the other. Each LFO has its <b>shape</b> —sine, triangle, saw, square and sample-and-hold random—, and its rate runs <b>free in hertz</b> or <b>synced</b> to a division of the bar, from four bars to 1/32. The switch changes which of the two is shown, because showing both takes up room to say that one of them does nothing.</p>
   <div class="gnota">Each slot also has a <b>multiplier</b>, the small drop-down after the destination: it reads its LFO at <b>÷8</b>, <b>÷4</b>, <b>÷2</b>, <b>×1</b>, <b>×2</b>, <b>×4</b> or <b>×8</b> of its rate. The slot follows the LFO's phase, so it never drifts from it or from the tempo, and with the random shape it draws a new value on each of its own steps. It only counts with an LFO as the source; with any other, the drop-down hides. It is the same as <b>Raids</b>', where it is told in full.</div>
   <p>The matrix has <b>eight slots</b>, in a single block of two columns by four rows, each with a source, a destination and a bipolar amount, and reads just like Raids': two drop-downs and one control. Several slots on the SAME destination add up, so eight at 0.125 do what one at 1 does. The <b>sources</b> are the three LFOs, the <b>vactrol</b> and its <b>memory</b> —which act as envelopes here, because the LPG <em>is</em> this instrument's envelope—, the note's velocity and the note itself. The <b>destinations</b> are grouped in the drop-down in the order of the panel: the <b>eight levels one by one</b>, the spectrum (sweep, focus, balance and Morph), the Lowpass Gate (brightness, decay, hit and memory), pitch, each LFO’s rate and the volume.</p>
   <div class="gnota">This is where the instrument gets interesting. A slow LFO on the <b>Sweep</b> with the focus set is the whole Verbos gesture in one slot; the <b>vactrol</b> on the sweep makes quiet notes sound like one partial and loud ones like eight; and the <b>note</b> on a harmonic's level leaves the instrument brighter at the top and cleaner at the bottom, which is what an acoustic instrument does.</div>
   <div class="gnota">The <b>times</b> are modulated as a factor —±1 multiplies or divides by four—; the <b>levels</b> and the controls that already run from 0 to 1 are summed and clipped. The <b>sweep</b> is summed in partial positions: with the amount at the maximum it travels all eight end to end.</div>
   <div class="gnota"><b>Pitch</b> is modulated sample by sample, so not even a fast vibrato steps; the levels, the sweep, the focus, the balance and Morph, some 1500 times a second, which is enough for any LFO. And with every slot empty the matrix costs nothing.</div>`,
    notas: {
      h1: 'Level of the fundamental, on the leftmost slider. The even/odd balance does not touch it.',
      h2: 'Level of harmonic 2, one octave above the fundamental.',
      h3: 'Level of harmonic 3, the fifth of the octave. It is the one that gives the stopped-pipe colour.',
      h4: 'Level of harmonic 4, two octaves.',
      h5: 'Level of harmonic 5, the major third. The one that sounds like tempered metal.',
      h6: 'Level of harmonic 6.',
      h7: 'Level of harmonic 7, the one outside equal temperament: it raises the harshness.',
      h8: 'Level of harmonic 8, three octaves.',
      bar: 'Which partial the focus window centres on. With the focus at zero it does nothing.',
      foco: 'How much it narrows the window around the sweep. At zero, transparent; at the maximum, almost a single partial.',
      pi: 'Balance between even and odd harmonics. At the centre it does nothing, and the fundamental is never affected.',
      mor: 'The waveform of the eight partials: sine at 0 %, triangle at 25, saw at 50, square at 75 and narrow pulse at 100, melting in between. At zero it is HarmOSC with pure sines.',
      lpgM: 'What the vactrol closes: the volume, the brightness, or both (BOTH, which is the classic).',
      disp: 'GATE keeps the vactrol open while the note is held; PULSE gives it a knock and lets it fall by itself.',
      gol: 'How long the vactrol takes to open. It is the attack, and it is always fast: rising quickly is half of what defines a vactrol.',
      cai: 'How long it takes to close, measured as the real time down to a tenth of the level.',
      bri: 'How far the filter reaches with the vactrol fully open. With the vactrol closed it drops to 30 Hz.',
      mem: 'How much the history weighs: with high memory, a long note leaves a longer tail than a short one.',
      lpgMod: 'The circuit behind the vactrol. VACTROL: a lowpass and a VCA, each with its own law. 292: the circuit of the Buchla 292, where the same resistance closes brightness and volume, and on FILTER with its resonance. With 292 the note takes somewhat longer than Decay to drop 20 dB, because the circuit holds the strike before closing.',
      oct: 'Transposition in octaves.',
      fin: 'Fine tuning in cents.',
      gl: 'Portamento between notes: the time it takes to arrive, gliding in semitones.',
      mono: 'MONO for lines with portamento; POLY for chords, up to eight voices.',
      l1s: 'LFO 1’s shape.',
      l1sy: 'LFO 1’s sync: free in hertz or tied to a division of the bar.',
      l1r: 'LFO 1’s rate in hertz, when running free.',
      l1dv: 'LFO 1’s division of the bar when synced.',
      l2s: 'LFO 2’s shape.',
      l2sy: 'LFO 2’s sync: free in hertz or tied to a division of the bar.',
      l2r: 'LFO 2’s rate in hertz, when running free.',
      l2dv: 'LFO 2’s division of the bar when synced.',
      l3s: 'LFO 3’s shape.',
      l3sy: 'LFO 3’s sync: free in hertz or tied to a division of the bar.',
      l3r: 'LFO 3’s rate in hertz. It ships very slow, meant as background drift.',
      l3dv: 'LFO 3’s division of the bar when synced.',
      m1s: 'Source of matrix slot 1.', m1d: 'Destination of slot 1.', m1a: 'Amount of slot 1, bipolar.', m1x: 'Multiplier of slot 1: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m2s: 'Source of matrix slot 2.', m2d: 'Destination of slot 2.', m2a: 'Amount of slot 2, bipolar.', m2x: 'Multiplier of slot 2: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m3s: 'Source of matrix slot 3.', m3d: 'Destination of slot 3.', m3a: 'Amount of slot 3, bipolar.', m3x: 'Multiplier of slot 3: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m4s: 'Source of matrix slot 4.', m4d: 'Destination of slot 4.', m4a: 'Amount of slot 4, bipolar.', m4x: 'Multiplier of slot 4: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m5s: 'Source of matrix slot 5.', m5d: 'Destination of slot 5.', m5a: 'Amount of slot 5, bipolar.', m5x: 'Multiplier of slot 5: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m6s: 'Source of matrix slot 6.', m6d: 'Destination of slot 6.', m6a: 'Amount of slot 6, bipolar.', m6x: 'Multiplier of slot 6: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m7s: 'Source of matrix slot 7.', m7d: 'Destination of slot 7.', m7a: 'Amount of slot 7, bipolar.', m7x: 'Multiplier of slot 7: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      m8s: 'Source of matrix slot 8.', m8d: 'Destination of slot 8.', m8a: 'Amount of slot 8, bipolar.', m8x: 'Multiplier of slot 8: the rate at which it reads its LFO, from ÷8 to ×8. It only counts with an LFO as the source.',
      vol: 'Output volume.'
    } },

  'inst-synth': { t: 'Bassic', busca: 'synthesizer subtractive bass lead sub oscillator',
    h: `<p>A classic subtractive synthesizer: two oscillators plus a sub, a filter with envelope and an amplitude envelope. It is the instrument you make a bass or a lead line with in thirty seconds.</p>
   <h3>Oscillators</h3>
   <p>The <b>Osc 1</b> and <b>Osc 2</b> buttons pick each one's waveform, and each press moves on to the next: <b>SAW</b>, <b>SQUARE</b>, <b>TRIANGLE</b> and <b>SINE</b>; number 2 also has <b>OFF</b>, which switches it off. <b>Detune</b> spreads them apart, from 0 to 50 cents —1 goes down by half and 2 up by the other half—, and it is what gives thickness. <b>Osc 2 octave</b> takes the second one up to two octaves up or down. <b>Sub</b> adds a sine one octave below: the bass's weight comes from there.</p>
   <h3>Filter and envelope</h3>
   <p>A <b>low pass</b> with its <b>Cutoff</b> and <b>Resonance</b>. <b>Env → filter</b> is how many hertz the cutoff opens when the note starts, before it falls back to the Cutoff over the attack and decay time; <b>velocity</b> rules that jump, so a soft note opens less. It is the "acid" control.</p>
   <p><b>ENVELOPE</b> is the volume's: <b>Attack</b>, <b>Decay</b>, <b>Sustain</b> and <b>Release</b>. Velocity also sets each note's level.</p>
   <h3>Output</h3>
   <p>The <b>Voices</b> switch: <b>POLYPHONIC</b> for chords and <b>MONO</b>, where each note cuts off the previous one, for bass lines. <b>Glide</b> slides each note from the previous one's pitch in that time —in POLYPHONIC too—; at zero, it jumps. And the <b>Volume</b>.</p>`,
    notas: {
      w1: 'Oscillator 1’s waveform: SAW, SQUARE, TRIANGLE or SINE.',
      w2: 'Oscillator 2’s waveform. OFF switches it off.',
      det: 'Oscillator 2’s detuning against 1, in cents. It is what gives thickness.',
      oct2: 'Oscillator 2’s octave.',
      sub: 'Level of the sub-oscillator, one octave below. The bass’s weight comes from here.',
      cut: 'Cutoff frequency of the low-pass filter.',
      res: 'The filter’s resonance.',
      env: 'How far the envelope opens the cutoff, in Hz, at full velocity: a soft note opens it less. It falls back to the Cutoff over the attack and decay time. It is the "acid" control.',
      a: 'Amplitude attack.', d: 'Decay.', s: 'Sustain.', r: 'Release.',
      mono: 'MONO for bass lines: each note cuts off the previous one; POLYPHONIC for chords.',
      gl: 'Portamento: each note slides from the previous one’s pitch, in this time. In POLYPHONIC too.',
      vol: 'Output volume.'
    } },

