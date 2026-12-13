// Obi: lo poco de JUCE que usa el motor de OB-Xf, sin JUCE (para wasm32).
#pragma once
#include <cstdint>
#include <cmath>
#include <string>
#include <memory>
#include <vector>
#include <algorithm>
#include <functional>
#include <unordered_set>
#include <unordered_map>
#include <atomic>
#include <array>
#define JUCE_DECLARE_NON_COPYABLE(c) c(const c&)=delete; c& operator=(const c&)=delete;
#define JUCE_DECLARE_NON_MOVEABLE(c) c(c&&)=delete; c& operator=(c&&)=delete;
#define JUCE_LEAK_DETECTOR(c)
#define JUCE_LITTLE_ENDIAN 1
#define jassert(x)
#define jassertfalse
namespace juce {
template <typename T> struct MathConstants {
  static constexpr T pi = static_cast<T>(3.141592653589793238L);
  static constexpr T twoPi = static_cast<T>(2 * 3.141592653589793238L);
  static constexpr T halfPi = static_cast<T>(3.141592653589793238L / 2);
  static constexpr T euler = static_cast<T>(2.71828182845904523536L);
  static constexpr T sqrt2 = static_cast<T>(1.4142135623730950488L);
};
template <typename T> constexpr T jlimit(T lo, T hi, T v) noexcept { return v < lo ? lo : (hi < v ? hi : v); }
template <typename T> constexpr T jmax(T a, T b) noexcept { return a < b ? b : a; }
template <typename T> constexpr T jmin(T a, T b) noexcept { return b < a ? b : a; }
template <typename T> inline int roundToInt(T v) noexcept { return (int)std::lround((double)v); }
class Random {
  int64_t seed;
 public:
  explicit Random(int64_t s) noexcept : seed(s) {}
  Random() noexcept : seed(nuevaSemilla()) {}
  static int64_t nuevaSemilla() { static int64_t n = 0x2b6f1d3a5c7e9; n = n * 6364136223846793005LL + 1442695040888963407LL; return n; }
  void setSeed(int64_t s) noexcept { seed = s; }
  int nextInt() noexcept { seed = (int64_t)(((((uint64_t)seed) * 0x5deece66dULL) + 11) & 0xffffffffffffULL); return (int)(seed >> 16); }
  int nextInt(int max) noexcept { return (int)((((unsigned int)nextInt()) * (uint64_t)max) >> 32); }
  float nextFloat() noexcept { auto r = (float)((uint32_t)nextInt() * (1.0 / 4294967296.0)); return r < 1.0f ? r : std::nextafter(1.0f, 0.0f); }
  double nextDouble() noexcept { return (uint32_t)nextInt() * (1.0 / 4294967296.0); }
  static Random &getSystemRandom() noexcept { static Random r; return r; }
};
struct ByteOrder {
  static constexpr uint32_t swap(uint32_t v) noexcept { return (v << 24) | ((v & 0xff00) << 8) | ((v >> 8) & 0xff00) | (v >> 24); }
  static uint32_t swapIfLittleEndian(uint32_t v) noexcept { return swap(v); }
  static uint32_t littleEndianInt(const void *b) noexcept { auto p = (const uint8_t *)b; return p[0] | (p[1] << 8) | (p[2] << 16) | ((uint32_t)p[3] << 24); }
  static uint32_t bigEndianInt(const void *b) noexcept { auto p = (const uint8_t *)b; return ((uint32_t)p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]; }
};
class String {
  std::string s;
 public:
  String() {}
  String(const char *c) : s(c ? c : "") {}
  String(const std::string &c) : s(c) {}
  String(int v) : s(std::to_string(v)) {}
  const std::string &toStdString() const { return s; }
  bool operator==(const String &o) const { return s == o.s; }
  String operator+(const String &o) const { return String(s + o.s); }
  int compare(const String &o) const { return s.compare(o.s); }
};
// El motor sólo guarda o lee la matriz en XML: aquí no hace nada.
class XmlElement {
 public:
  explicit XmlElement(const char *) {}
  template <typename T> void setAttribute(const char *, T) {}
  void addChildElement(XmlElement *e) { delete e; }
  std::vector<XmlElement *> getChildIterator() const { return {}; }
  int getIntAttribute(const char *, int d = 0) const { return d; }
  double getDoubleAttribute(const char *, double d = 0) const { return d; }
  String getStringAttribute(const char *, const String &d = String()) const { return d; }
};
// Cola de un solo hilo (el worklet sólo tiene uno).
class AbstractFifo {
  int cap, rd = 0, wr = 0;
 public:
  explicit AbstractFifo(int c) : cap(c) {}
  int getNumReady() const { return wr >= rd ? wr - rd : cap - rd + wr; }
  int getFreeSpace() const { return cap - getNumReady() - 1; }
  struct Scope { int startIndex1, blockSize1, startIndex2, blockSize2; };
  Scope write(int n) {
    n = std::min(n, getFreeSpace()); Scope sc{wr, std::min(n, cap - wr), 0, 0}; sc.blockSize2 = n - sc.blockSize1; wr = (wr + n) % cap; return sc;
  }
  Scope read(int n) {
    n = std::min(n, getNumReady()); Scope sc{rd, std::min(n, cap - rd), 0, 0}; sc.blockSize2 = n - sc.blockSize1; rd = (rd + n) % cap; return sc;
  }
};
} // namespace juce
namespace std { template <> struct hash<juce::String> { size_t operator()(const juce::String &s) const { return hash<string>()(s.toStdString()); } }; }
