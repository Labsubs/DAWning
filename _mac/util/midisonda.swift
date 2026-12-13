// SONDA MIDI PARA DAWning (fase 6h, 4-dic-2026): medir el MIDI de la app ANTES de hacerlo nativo, sin aparatos.
// Abre dos puertos virtuales de CoreMIDI con el mismo nombre, «Sonda MIDI DAWning»:
//  · una FUENTE que, cuando la página se lo pide (CC 119 = 127 por el canal 16, que le llega al destino), toca
//    una nota cada <periodo> ms —note-on de la 81 a velocidad 100 y, 60 ms después, su note-off— con la hora de
//    Mach del momento en que sale en la marca del paquete, hasta que la página manda CC 119 = 0;
//  · un DESTINO que apunta todo lo que le llega, con su marca y la hora de llegada. El destino pide recibirlo EN
//    CUANTO SE MANDA (kMIDIPropertyAdvanceScheduleTimeMuSec ≠ 0, como un controlador que programa él mismo sus
//    salidas): así se ve con qué marca manda DAWning cada tick y cada nota, y con cuánta anticipación, no sólo
//    cuándo acaba saliendo.
// Escribe en <archivo>, una línea por suceso, con las horas en ns de Mach desde que arrancó la sonda:
//   base <mach_absolute_time> <numer> <denom>
//   on <n> <t>   ·   off <n> <t>              lo que toca la fuente (t, la marca del paquete = cuándo salió)
//   r <marca|-> <llegada> <bytes en hex>     lo que llega al destino («-»: marca 0, «ahora»)
// Se para sola a los <segundos>, o en cuanto existe <archivo>.fin.
//   midisonda <segundos> <periodo_ms> <archivo>
import CoreMIDI
import Foundation
setvbuf(stdout, nil, _IOLBF, 0)
let args = CommandLine.arguments
guard args.count > 3, let SEG = Double(args[1]), let PER = Double(args[2]) else { print("uso: midisonda <segundos> <periodo_ms> <archivo>"); exit(2) }
let RUTA = args[3]
let NOMBRE = "Sonda MIDI DAWning"
var tb = mach_timebase_info_data_t(); _ = mach_timebase_info(&tb)
let NUM = Int64(tb.numer), DEN = Int64(tb.denom)
let T0 = mach_absolute_time()
func rel(_ h: UInt64) -> Int64 { (Int64(bitPattern: h) - Int64(bitPattern: T0)) * NUM / DEN }
func tics(_ ns: Double) -> UInt64 { UInt64(max(0, ns) * Double(DEN) / Double(NUM)) }

FileManager.default.createFile(atPath: RUTA, contents: nil)
guard let fh = FileHandle(forWritingAtPath: RUTA) else { print("no puedo escribir \(RUTA)"); exit(1) }
try? FileManager.default.removeItem(atPath: RUTA + ".fin")
let cerrojo = NSLock()
var lineas = [String](), tocando = false, acabar = false, cuenta = [String: Int]()
func apunta(_ s: String, _ tipo: String) { cerrojo.lock(); lineas.append(s); cuenta[tipo, default: 0] += 1; cerrojo.unlock() }
func vuelca() {
  cerrojo.lock(); let l = lineas; lineas = []; cerrojo.unlock()
  if !l.isEmpty { fh.write((l.joined(separator: "\n") + "\n").data(using: .utf8)!) }
}
func tocandoAhora() -> Bool { cerrojo.lock(); let t = tocando; cerrojo.unlock(); return t }
apunta("base \(T0) \(tb.numer) \(tb.denom)", "base")

var cli = MIDIClientRef()
var st = MIDIClientCreateWithBlock("sonda-midi-dawning" as CFString, &cli, nil)
guard st == 0 else { print("MIDIClientCreate: \(st)"); exit(1) }
var src = MIDIEndpointRef()
st = MIDISourceCreate(cli, NOMBRE as CFString, &src)
guard st == 0 else { print("MIDISourceCreate: \(st)"); exit(1) }
var dst = MIDIEndpointRef()
st = MIDIDestinationCreateWithBlock(cli, NOMBRE as CFString, &dst) { lista, _ in
  let llegada = mach_absolute_time()
  for pk in lista.unsafeSequence() {
    let largo = min(Int(pk.pointee.length), 256), marca = pk.pointee.timeStamp
    var b = [UInt8](); b.reserveCapacity(largo)
    withUnsafeBytes(of: pk.pointee.data) { r in for i in 0..<largo { b.append(r[i]) } }
    // el mando de la página: CC 119 por el canal 16
    if b.count >= 3 { for i in 0...(b.count - 3) where b[i] == 0xBF && b[i + 1] == 119 { cerrojo.lock(); tocando = b[i + 2] >= 64; cerrojo.unlock() } }
    apunta("r \(marca == 0 ? "-" : String(rel(marca))) \(rel(llegada)) " + b.map { String(format: "%02X", $0) }.joined(), "r")
  }
}
guard st == 0 else { print("MIDIDestinationCreate: \(st)"); exit(1) }
let stA = MIDIObjectSetIntegerProperty(dst, kMIDIPropertyAdvanceScheduleTimeMuSec, 1_000_000)

let memP = UnsafeMutableRawPointer.allocate(byteCount: 1024, alignment: 8)
func manda(_ d: [UInt8], _ marca: UInt64) {
  let pl = memP.bindMemory(to: MIDIPacketList.self, capacity: 1)
  let pk = MIDIPacketListInit(pl)
  _ = MIDIPacketListAdd(pl, 1024, pk, marca, d.count, d)
  _ = MIDIReceived(src, pl)
}
var nota = 0
let hilo = Thread {
  while !acabar {
    if !tocandoAhora() { usleep(2000); continue }
    let inicio = mach_absolute_time() &+ tics(20e6)
    var k = 0
    while tocandoAhora() && !acabar {
      let tOn = inicio &+ tics(Double(k) * PER * 1e6)
      _ = mach_wait_until(tOn)
      var s = mach_absolute_time(); manda([0x90, 81, 100], s); apunta("on \(nota) \(rel(s))", "on")
      _ = mach_wait_until(tOn &+ tics(60e6))
      s = mach_absolute_time(); manda([0x80, 81, 0], s); apunta("off \(nota) \(rel(s))", "off")
      k += 1; nota += 1
    }
  }
}
hilo.qualityOfService = .userInteractive
hilo.start()

print("sonda lista: «\(NOMBRE)», fuente y destino · una nota cada \(PER) ms cuando se pida · anticipación del destino: \(stA == 0 ? "sí" : "no (\(stA))") · hasta \(SEG) s o \(RUTA).fin")
let fin = Date().addingTimeInterval(SEG)
while Date() < fin && !FileManager.default.fileExists(atPath: RUTA + ".fin") { Thread.sleep(forTimeInterval: 0.1); vuelca() }
acabar = true
Thread.sleep(forTimeInterval: 0.3); vuelca()
cerrojo.lock(); let c = cuenta; cerrojo.unlock()
MIDIEndpointDispose(src); MIDIEndpointDispose(dst); MIDIClientDispose(cli)
fh.closeFile()
print("sonda: fuera · notas tocadas \(c["on"] ?? 0) · paquetes recibidos \(c["r"] ?? 0)")
