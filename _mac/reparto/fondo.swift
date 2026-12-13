// DAWning · el fondo de la ventana del .dmg (lo usa _mac/repartir.sh)
//   swift fondo.swift SALIDA.png ESCALA
// 640 × 420 puntos: DAWning (Mac) (110, 165) y DAWning (Chrome) (250, 165) a
// la izquierda, Aplicaciones a la derecha (520, 165), y abajo Léeme.txt (250, 305) y Readme.txt (390, 305). Las posiciones
// las pone repartir.sh; aquí sólo se dibuja lo que va detrás.
import AppKit
let args = CommandLine.arguments
let salida = args[1], k = CGFloat(Double(args[2]) ?? 1)
let W: CGFloat = 640, H: CGFloat = 420
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(W * k), pixelsHigh: Int(H * k), bitsPerSample: 8,
  samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
rep.size = NSSize(width: W, height: H)
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
// Fondo claro: el Finder escribe los nombres de los iconos en negro (en modo
// claro) y sobre el gris oscuro de DAWning no se leerían.
NSGradient(starting: NSColor(srgbRed: 0.965, green: 0.960, blue: 0.950, alpha: 1),
           ending: NSColor(srgbRed: 0.900, green: 0.895, blue: 0.885, alpha: 1))!.draw(in: NSRect(x: 0, y: 0, width: W, height: H), angle: -90)
func texto(_ s: String, _ y: CGFloat, _ tam: CGFloat, _ peso: NSFont.Weight, _ alfa: CGFloat) {
  let p = NSMutableParagraphStyle(); p.alignment = .center
  let at: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: tam, weight: peso),
    .foregroundColor: NSColor(white: 0.10, alpha: alfa), .paragraphStyle: p]
  (s as NSString).draw(in: NSRect(x: 0, y: H - y - tam * 1.3, width: W, height: tam * 1.6), withAttributes: at)
}
texto("DAWning", 34, 26, .semibold, 0.95)
texto("Arrastra las apps a Aplicaciones · Drag the apps to Applications", 72, 13, .regular, 0.6)
// La flecha entre los dos iconos (y = 165 desde arriba).
let y = H - 165
let c = NSColor(srgbRed: 0.93, green: 0.52, blue: 0.12, alpha: 0.9)
c.setStroke(); c.setFill()
let l = NSBezierPath(); l.lineWidth = 3; l.lineCapStyle = .round
l.move(to: NSPoint(x: 330, y: y)); l.line(to: NSPoint(x: 418, y: y)); l.stroke()
let f = NSBezierPath(); f.move(to: NSPoint(x: 430, y: y)); f.line(to: NSPoint(x: 414, y: y + 9)); f.line(to: NSPoint(x: 414, y: y - 9)); f.close(); f.fill()
texto("Qué es cada una y cómo abrirla: «Léeme.txt» · What each one is and how to open it: «Readme.txt»", 392, 11, .regular, 0.5)
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: salida))
