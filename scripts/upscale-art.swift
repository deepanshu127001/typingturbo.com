import VideoToolbox
import CoreImage
import ImageIO
import UniformTypeIdentifiers
setbuf(stdout,nil)
// 4x upscale with the AI scaler built into macOS 26. Build: swiftc -O -swift-version 5 scripts/upscale-art.swift -o upscale-art
// usage: upscale-art <in-dir> <out-dir> [theme-id ...]   (folders of PNGs; the out-dir must exist)
let a=CommandLine.arguments; let inD=URL(fileURLWithPath:a[1]), outD=URL(fileURLWithPath:a[2])
let ctx=CIContext(options:[.workingColorSpace:NSNull()])
let srgb=CGColorSpace(name:CGColorSpace.sRGB)!
@available(macOS 26.0,*) func cfg(_ w:Int,_ h:Int)->VTSuperResolutionScalerConfiguration? { VTSuperResolutionScalerConfiguration(frameWidth:w,frameHeight:h,scaleFactor:4,inputType:.image,usePrecomputedFlow:false,qualityPrioritization:.normal,revision:.revision1) }
func buf(_ attrs:[String:Any],_ w:Int,_ h:Int)->CVPixelBuffer { var b:CVPixelBuffer?; var f=attrs[kCVPixelBufferPixelFormatTypeKey as String]; if let l=f as? [Any]{f=l.first}
 let t=(f as? NSNumber)?.uint32Value ?? kCVPixelFormatType_64RGBAHalf
 let r=CVPixelBufferCreate(nil,w,h,t,[kCVPixelBufferIOSurfacePropertiesKey as String:[:]] as CFDictionary,&b); if r != 0 {print("buffer error",r);exit(1)}; return b! }
if #available(macOS 26.0,*) {
 print("supported",VTSuperResolutionScalerConfiguration.isSupported)
 guard VTSuperResolutionScalerConfiguration.isSupported else {exit(2)}
 let names = a.count>3 ? Array(a[3...]).map{$0+".png"} : try FileManager.default.contentsOfDirectory(atPath:inD.path).filter{$0.hasSuffix(".png")}
 var proc:VTFrameProcessor?; var c:VTSuperResolutionScalerConfiguration?; var n=0
 for f in names {
  guard let im=CIImage(contentsOf:inD.appendingPathComponent(f),options:[.colorSpace:NSNull()]) else {print("read fail",f);continue}
  let w=Int(im.extent.width)/2*2,h=Int(im.extent.height)/2*2
  if c==nil || c!.frameWidth != w || c!.frameHeight != h {
   guard let k=cfg(w,h) else {print("no config",w,h);exit(3)}
   if k.configurationModelStatus != .ready { print("downloading model"); let s=DispatchSemaphore(value:0); var er:Error?
    k.downloadConfigurationModel{er=$0;s.signal()}
    if s.wait(timeout:.now()+75) == .timedOut {print("still downloading",k.configurationModelPercentageAvailable);exit(4)}; if let er {print("download error",er);exit(5)} }
   proc?.endSession(); let p=VTFrameProcessor(); try p.startSession(configuration:k); proc=p; c=k
   if n==0 {print("src",k.sourcePixelBufferAttributes,"dst",k.destinationPixelBufferAttributes)}
  }
  let sb=buf(c!.sourcePixelBufferAttributes,w,h), db=buf(c!.destinationPixelBufferAttributes,w*4,h*4)
  ctx.render(im,to:sb,bounds:CGRect(x:0,y:0,width:w,height:h),colorSpace:nil)
  let t=CMTime(value:CMTimeValue(n),timescale:30)
  let prm=VTSuperResolutionScalerParameters(sourceFrame:VTFrameProcessorFrame(buffer:sb,presentationTimeStamp:t)!,previousFrame:nil,previousOutputFrame:nil,opticalFlow:nil,submissionMode:.random,destinationFrame:VTFrameProcessorFrame(buffer:db,presentationTimeStamp:t)!)!
  let s=DispatchSemaphore(value:0); var er:Error?
  proc!.process(parameters:prm){_,e in er=e;s.signal()}
  s.wait(); if let er {print("process error",f,er);continue}
  let out=CIImage(cvPixelBuffer:db,options:[.colorSpace:NSNull()])
  guard let cg=ctx.createCGImage(out,from:out.extent,format:.RGBA8,colorSpace:srgb) else {print("cg fail");continue}
  let d=CGImageDestinationCreateWithURL(outD.appendingPathComponent(f) as CFURL,UTType.png.identifier as CFString,1,nil)!
  CGImageDestinationAddImage(d,cg,nil); CGImageDestinationFinalize(d); n+=1
 }
 proc?.endSession(); print("done",n)
}
