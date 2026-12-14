// Finds the body joints on pictures, with the pose detection built into macOS. Nothing is sent anywhere.
//   swiftc -O tools/joints.swift -o /tmp/joints && /tmp/joints media/close/*.jpg
// Each joint is x, y, confidence. Copy x and y (rounded) into poses.js.
import Vision
import AppKit
let names: [(VNHumanBodyPoseObservation.JointName,String)] = [(.nose,"nose"),(.neck,"neck"),(.leftShoulder,"shL"),(.rightShoulder,"shR"),(.leftElbow,"elL"),(.rightElbow,"elR"),(.leftWrist,"wrL"),(.rightWrist,"wrR"),(.leftHip,"hipL"),(.rightHip,"hipR"),(.leftKnee,"knL"),(.rightKnee,"knR"),(.leftAnkle,"anL"),(.rightAnkle,"anR")]
var out: [String: Any] = [:]
for path in CommandLine.arguments.dropFirst() {
  let url = URL(fileURLWithPath: path)
  guard let src = CGImageSourceCreateWithURL(url as CFURL, nil), let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { continue }
  let req = VNDetectHumanBodyPoseRequest()
  try? VNImageRequestHandler(cgImage: img, options: [:]).perform([req])
  var people: [[String:[Double]]] = []
  for o in req.results ?? [] {
    var p: [String:[Double]] = [:]
    for (n,k) in names { if let r = try? o.recognizedPoint(n) { p[k] = [Double(r.location.x)*Double(img.width), (1-Double(r.location.y))*Double(img.height), Double(r.confidence)] } }
    people.append(p)
  }
  out[url.lastPathComponent] = ["w": img.width, "h": img.height, "people": people]
}
print(String(data: try! JSONSerialization.data(withJSONObject: out), encoding: .utf8)!)
