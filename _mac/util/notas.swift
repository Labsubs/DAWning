// DAWning · fase 6k (5-dic-2026): notas a un aparato MIDI, para medir sus entradas de audio.
// notas <parte del nombre del destino> <segundos>
// Cada 0,6–0,9 s (sin ritmo fijo, para que la correlación no se confunda de golpe), nota 60
// por los canales 1 a 12 y nota 36 por el 10, velocidad 110, 80 ms. Al acabar, todo apagado.
import CoreMIDI
import Foundation

let args = CommandLine.arguments
guard args.count >= 3, let segundos = Double(args[2]) else { print("notas <destino> <segundos>"); exit(1) }
let patron = args[1].lowercased()

var cli = MIDIClientRef()
var st = MIDIClientCreateWithBlock("notas-dawning" as CFString, &cli, nil)
guard st == 0 else { print("MIDIClientCreate: \(st)"); exit(1) }
var puerto = MIDIPortRef()
st = MIDIOutputPortCreate(cli, "salida" as CFString, &puerto)
guard st == 0 else { print("MIDIOutputPortCreate: \(st)"); exit(1) }

func nombre(_ o: MIDIObjectRef) -> String {
  var n: Unmanaged<CFString>?
  if MIDIObjectGetStringProperty(o, kMIDIPropertyDisplayName, &n) == 0, let s = n?.takeRetainedValue() { return s as String }
  return "?"
}
var destino: MIDIEndpointRef = 0
var nombres: [String] = []
for i in 0..<MIDIGetNumberOfDestinations() {
  let d = MIDIGetDestination(i); let n = nombre(d); nombres.append(n)
  if destino == 0 && n.lowercased().contains(patron) { destino = d }
}
print("destinos: " + nombres.joined(separator: " · "))
guard destino != 0 else { print("no hay ningún destino con «\(patron)»"); exit(0) }
print("a: " + nombre(destino))

let mem = UnsafeMutableRawPointer.allocate(byteCount: 1024, alignment: 8)
func manda(_ d: [UInt8]) {
  let pl = mem.bindMemory(to: MIDIPacketList.self, capacity: 1)
  let pk = MIDIPacketListInit(pl)
  _ = MIDIPacketListAdd(pl, 1024, pk, 0, d.count, d)
  _ = MIDISend(puerto, destino, pl)
}
func golpe(_ on: Bool) {
  var d: [UInt8] = []
  for c in 0..<12 { d += [UInt8(on ? 0x90 : 0x80) | UInt8(c), 60, on ? 110 : 0] }
  d += [UInt8(on ? 0x99 : 0x89), 36, on ? 110 : 0]
  manda(d)
}
let fin = Date().addingTimeInterval(segundos)
var k = 0
let esperas = [0.62, 0.81, 0.70, 0.88, 0.66, 0.75]
usleep(1_500_000)
while Date() < fin {
  golpe(true); usleep(80_000); golpe(false)
  k += 1
  usleep(UInt32((esperas[k % esperas.count] - 0.08) * 1e6))
}
for c in 0..<16 { manda([0xB0 | UInt8(c), 123, 0]) }
print("\(k) golpes")
