// SONDA DE LA CONSOLE 1 FADER (4-dic-2026). Escucha lo que manda la Fader («Console 1 Fader») y cuenta, segundo a
// segundo, sus mensajes por tipo de SysEx (53 latido, 24 tras las luces, 11 acuse de medidores, 13 acuse de motores,
// 18 fader, 00 botón) y los CC. Con «imitar», además le manda lo que le manda el soporte propio de DAWning
// (`c1fLuces`, `c1fMedidores`, `c1fPintar`): l = la llamada (52) cada segundo, u = las luces (01) cada 250 ms,
// m = los medidores (10) cada 70 ms, c = los motores por CC 100 + 2i.
//   fader escuchar <seg>          fader imitar <seg> <lumc>
import CoreMIDI
import Foundation
setvbuf(stdout, nil, _IOLBF, 0)
let a = CommandLine.arguments
let modo = a.count > 1 ? a[1] : "escuchar", seg = a.count > 2 ? (Double(a[2]) ?? 10) : 10, que = a.count > 3 ? a[3] : ""
func nombre(_ o: MIDIObjectRef) -> String { var s: Unmanaged<CFString>?; MIDIObjectGetStringProperty(o, kMIDIPropertyDisplayName, &s); return (s?.takeRetainedValue() as String?) ?? "?" }
var cli = MIDIClientRef(); MIDIClientCreateWithBlock("sonda-fader" as CFString, &cli, nil)
guard let src = (0..<MIDIGetNumberOfSources()).map({ MIDIGetSource($0) }).first(where: { nombre($0) == "Console 1 Fader" }),
      let dst = (0..<MIDIGetNumberOfDestinations()).map({ MIDIGetDestination($0) }).first(where: { nombre($0) == "Console 1 Fader" }) else { print("SIN Console 1 Fader"); exit(1) }
let cerrojo = NSLock(); var cuenta = [String: Int](); var buf = [UInt8](); var enSx = false
func contar(_ k: String) { cerrojo.lock(); cuenta[k, default: 0] += 1; cerrojo.unlock() }
func byte(_ b: UInt8) {
  if b == 0xF0 { buf = [b]; enSx = true; return }
  if enSx { buf.append(b); if b == 0xF7 { enSx = false; if buf.count > 2 { contar(String(format: "%02X", buf[2])) } }; return }
  if b & 0xF0 == 0xB0 { contar("cc") } else if b & 0x80 != 0 && b < 0xF8 { contar(String(format: "st%02X", b)) }
}
var inP = MIDIPortRef()
MIDIInputPortCreateWithBlock(cli, "in" as CFString, &inP) { lista, _ in
  for pk in lista.unsafeSequence() { let n = Int(pk.pointee.length); withUnsafeBytes(of: pk.pointee.data) { r in for i in 0..<min(n, 256) { byte(r[i]) } } }
}
MIDIPortConnectSource(inP, src, nil)
var outP = MIDIPortRef(); MIDIOutputPortCreate(cli, "out" as CFString, &outP)
func enviar(_ d: [UInt8]) {
  let tam = 1024, mem = UnsafeMutableRawPointer.allocate(byteCount: tam, alignment: 8)
  let pl = mem.bindMemory(to: MIDIPacketList.self, capacity: 1)
  let pk = MIDIPacketListInit(pl); _ = MIDIPacketListAdd(pl, tam, pk, 0, d.count, d)
  MIDISend(outP, dst, pl); mem.deallocate()
}
var tabla = [UInt32](repeating: 0, count: 256)
for i in 0..<256 { var c = UInt32(i); for _ in 0..<8 { c = c & 1 != 0 ? (c >> 1) ^ 0xEDB88320 : c >> 1 }; tabla[i] = c }
func crc(_ b: [UInt8]) -> UInt32 { var c: UInt32 = 0xFFFFFFFF; for x in b { c = (c >> 8) ^ tabla[Int((c ^ UInt32(x)) & 0xFF)] }; return c ^ 0xFFFFFFFF }
func trama(_ tipo: UInt8, _ d: [UInt8]) -> [UInt8] {
  var m: [UInt8] = [0xF0, 0x7D, tipo & 0x7F, 0, 0, 0, UInt8(d.count & 0x7F), UInt8((d.count >> 7) & 0x7F)] + d.map { $0 & 0x7F }
  let c = crc(m), by: [UInt8] = [UInt8(c >> 24), UInt8((c >> 16) & 255), UInt8((c >> 8) & 255), UInt8(c & 255)]
  var h: UInt8 = 0; for i in 0..<4 { h |= (by[i] >> 7) << UInt8(3 - i) }
  m += by.map { $0 & 0x7F }; m += [h, 0xF7]; return m
}
func luces() -> [UInt8] {
  var d = [UInt8](repeating: 0, count: 170); d[132] = 29; d[141] = 29; d[142] = 8
  for i in 0..<10 { let o = [0, 48, 96, 144][i % 4] + 13 * (i / 4); d[o] = 3; d[o + 1] = 1; d[o + 2] = 1; for k in 3..<11 { d[o + k] = 0x1E } }
  return d
}
let t0 = Date(); var ultS = -1, ultL = -1.0, ultU = -1.0, ultM = -1.0, ultC = -1.0
let imita = modo == "imitar"
while Date().timeIntervalSince(t0) < seg {
  let t = Date().timeIntervalSince(t0)
  if imita {
    if que.contains("l") && t - ultL >= 1.0 { enviar(trama(0x52, [0x7F])); ultL = t }
    if que.contains("u") && t - ultU >= 0.25 { enviar(trama(0x01, luces())); ultU = t }
    if que.contains("m") && t - ultM >= 0.07 { enviar(trama(0x10, (0..<10).flatMap { _ in [UInt8(0), UInt8(29)] })); ultM = t }
    if que.contains("c") && t - ultC >= 0.5 { for i in 0..<10 { enviar([0xB0, UInt8(100 + 2 * i), UInt8(t < seg / 2 ? 40 + 4 * i : 80 - 4 * i)]) }; ultC = t }
  }
  let s = Int(t)
  if s != ultS && ultS >= 0 {
    cerrojo.lock(); let c = cuenta; cuenta = [:]; cerrojo.unlock()
    print(String(format: "  t=%2d  ", ultS + 1) + ["53", "24", "11", "13", "18", "00", "cc"].map { "\($0):\(c[$0] ?? 0)" }.joined(separator: " ") + (c.keys.filter { !["53", "24", "11", "13", "18", "00", "cc"].contains($0) }.map { " \($0):\(c[$0]!)" }.joined()))
  }
  ultS = s
  Thread.sleep(forTimeInterval: 0.005)
}
