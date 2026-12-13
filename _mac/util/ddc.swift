// SONDA DEL «DIRECT DAW CONTROL» DE SOFTUBE (4-dic-2026). El On-Screen Display sólo enseña nombres, colores y
// números de pista, y sólo deja la Console 1 Fader llevar el mezclador del DAW, si el DAW le habla por el puerto
// virtual «Softube OSD DAW»: JSON dentro de SysEx (F0 7D "stc1" {…} F7), con saludo, lote de pistas y cambios.
// Esta sonda se presenta, manda unas pistas de prueba y escribe todo lo que contesta el OSD; al acabar, RESET.
//   ddc <seg> <dawName> [pistas «Nombre:RRGGBB,…»]
//   ddc oir <seg>       sólo escucha lo que el OSD les manda a los DAW (no saluda ni manda nada): con DAWning
//                       hablándole, enseña qué pide cada botón de la Fader
import CoreMIDI
import Foundation
setvbuf(stdout, nil, _IOLBF, 0)
let a = CommandLine.arguments
let soloOir = a.count > 1 && a[1] == "oir"
let seg = soloOir ? (a.count > 2 ? (Double(a[2]) ?? 60) : 60) : (a.count > 1 ? (Double(a[1]) ?? 15) : 15), daw = !soloOir && a.count > 2 ? a[2] : "DAWning"
let pistas = a.count > 3 ? a[3].split(separator: ",").map { String($0) } : ["Bombo:E04040", "Bajo:4060E0", "Voz:40C060"]
func nombre(_ o: MIDIObjectRef) -> String { var s: Unmanaged<CFString>?; MIDIObjectGetStringProperty(o, kMIDIPropertyDisplayName, &s); return (s?.takeRetainedValue() as String?) ?? "?" }
let fuentes = (0..<MIDIGetNumberOfSources()).map { MIDIGetSource($0) }, destinos = (0..<MIDIGetNumberOfDestinations()).map { MIDIGetDestination($0) }
print("fuentes: " + fuentes.map(nombre).joined(separator: " | ")); print("destinos: " + destinos.map(nombre).joined(separator: " | "))
guard let src = fuentes.first(where: { nombre($0).contains("Softube OSD DAW") }), let dst = destinos.first(where: { nombre($0).contains("Softube OSD DAW") }) else { print("SIN «Softube OSD DAW»"); exit(1) }
var cli = MIDIClientRef(); MIDIClientCreateWithBlock("sonda-ddc" as CFString, &cli, nil)
let t0 = Date(); func t() -> String { String(format: "%6.2f", Date().timeIntervalSince(t0)) }
let cerrojo = NSLock(); var buf = [UInt8](); var enSx = false; var ccs = 0; var acuse = false
var pendientes: [String] = []
func llega(_ m: [UInt8]) {
  if m.count > 7, m[1] == 0x7D, String(bytes: m[2..<6], encoding: .ascii) == "stc1" {
    let j = String(bytes: m[6..<(m.count - 1)], encoding: .utf8) ?? "?"
    print("\(t()) ← \(j.replacingOccurrences(of: "\n", with: " ").replacingOccurrences(of: "  ", with: "").prefix(600))")
    pendientes.append(j)
  } else { print("\(t()) ← sysex \(m.count) B: " + m.prefix(16).map { String(format: "%02X", $0) }.joined(separator: " ")) }
}
var inP = MIDIPortRef()
MIDIInputPortCreateWithBlock(cli, "in" as CFString, &inP) { lista, _ in
  for pk in lista.unsafeSequence() { let n = Int(pk.pointee.length); withUnsafeBytes(of: pk.pointee.data) { r in
    cerrojo.lock(); defer { cerrojo.unlock() }
    for i in 0..<min(n, 256) { let b = r[i]
      if b == 0xF0 { buf = [b]; enSx = true; continue }
      if enSx { buf.append(b); if b == 0xF7 { enSx = false; llega(buf) }; continue }
      if b & 0xF0 == 0xB0 { ccs += 1 }
    } } }
}
MIDIPortConnectSource(inP, src, nil)
var outP = MIDIPortRef(); MIDIOutputPortCreate(cli, "out" as CFString, &outP)
func enviar(_ d: [UInt8]) {
  let tam = d.count + 256, mem = UnsafeMutableRawPointer.allocate(byteCount: tam, alignment: 8)
  let pl = mem.bindMemory(to: MIDIPacketList.self, capacity: 1)
  let pk = MIDIPacketListInit(pl); _ = MIDIPacketListAdd(pl, tam, pk, 0, d.count, d)
  MIDISend(outP, dst, pl); mem.deallocate()
}
func json(_ o: Any) { let d = try! JSONSerialization.data(withJSONObject: o); let s = String(data: d, encoding: .utf8)!
  print("\(t()) → \(s.prefix(300))"); enviar([0xF0, 0x7D] + Array("stc1".utf8) + Array(s.utf8) + [0xF7]) }
if soloOir {
  print("\(t()) escuchando \(Int(seg)) s")
  while Date().timeIntervalSince(t0) < seg { cerrojo.lock(); pendientes = []; cerrojo.unlock(); Thread.sleep(forTimeInterval: 0.05) }
  cerrojo.lock(); print("\(t()) CC: \(ccs)"); cerrojo.unlock()
  exit(0)
}
var lote: [[String: Any]] = []
for (i, p) in pistas.enumerated() {
  let q = p.split(separator: ":"), n = String(q[0]), c = UInt32(q.count > 1 ? String(q[1]) : "808080", radix: 16) ?? 0x808080
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255
  var o: [String: Any] = ["trackId": "dw\(i + 1)", "name": n, "color": Int(r | (g << 8) | (b << 16)), "track": i + 1, "selected": i == 0,
    "maxVolumeValue": 6.0, "volume": 0.0, "pan": 0.5, "mute": false, "solo": false, "maxSendValue": 0.0, "meter": [0.0, 0.0], "isActive": true]
  for s in 1...6 { o["send\(s)"] = "-Infinity"; o["send\(s)On"] = false }
  lote.append(o)
}
var activo = false, saludos = 0, hecho = Set<Int>()
func saludo() { activo = false; saludos += 1; json(["handshake": ["dawName": daw, "protocolVersion": [1, 3]]]) }
saludo()
func cc(_ a: UInt8, _ b: UInt8, _ c: UInt8) { enviar([a, b, c]) }
while Date().timeIntervalSince(t0) < seg {
  cerrojo.lock(); let ms = pendientes; pendientes = []; cerrojo.unlock()
  for j in ms {
    guard let o = try? JSONSerialization.jsonObject(with: Data(j.utf8)) as? [String: Any] else { continue }
    if let c = o["cmd"] as? String {
      if c.contains("RESET") { if saludos < 6 { saludo() } else { print("   (demasiados RESET: no se saluda más)") } }
      if c.contains("ENABLE") && !c.contains("DISABLE") { activo = true }
      if c.contains("DISABLE") { activo = false }
    } else if let h = o["handshake"] as? [String: Any] {
      if (h["ack"] as? Bool) == true { activo = true; json(["trackBatch": lote]) } else { activo = false }
    }
  }
  let s = Date().timeIntervalSince(t0)
  func una(_ k: Int, _ f: () -> Void) { if s >= Double(k) && !hecho.contains(k) && activo { hecho.insert(k); f() } }
  una(5) { json(["trackId": "dw2", "name": "Bajo (renombrado)"]) }
  una(6) { json(["trackId": "dw1", "selected": false]); json(["trackId": "dw3", "selected": true]) }
  una(7) { json(["trackId": "dw2", "track": 3]); json(["trackId": "dw3", "track": 2]) }
  una(8) { json(["trackId": "dw1", "volume": -12.0]); json(["trackId": "dw1", "mute": true]) }
  una(9) { for i in 0..<3 { let v = 9000 - 2000 * i; cc(0xB0, UInt8(2 * i), UInt8((v >> 7) & 127)); cc(0xB0, UInt8(2 * i + 1), UInt8(v & 127)); cc(0xB1, UInt8(2 * i), UInt8((v >> 7) & 127)); cc(0xB1, UInt8(2 * i + 1), UInt8(v & 127)) }; print("\(t()) → medidores") }
  Thread.sleep(forTimeInterval: 0.02)
}
print("\(t()) saludos: \(saludos), activo: \(activo)")
cerrojo.lock(); print("\(t()) CC recibidos: \(ccs)"); cerrojo.unlock()
json(["cmd": "RESET"]); Thread.sleep(forTimeInterval: 0.3)
