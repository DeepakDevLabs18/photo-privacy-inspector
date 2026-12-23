function inspectJPEG(buffer){
 const data=new DataView(buffer),out={exif:false,gpsDirectory:false,xmp:false}
 if(data.byteLength<4||data.getUint16(0)!==0xffd8)throw Error('Choose a JPEG photo.')
 for(let p=2;p+4<=data.byteLength;){
  if(data.getUint8(p)!==255)throw Error('Invalid JPEG segment.')
  const tag=data.getUint8(p+1)
  if(tag===218||tag===217)break
  if(tag===255){p++;continue}
  const size=data.getUint16(p+2),end=p+2+size
  if(size<2||end>data.byteLength)throw Error('Truncated JPEG segment.')
  if(tag===225){
   const label=new TextDecoder().decode(new Uint8Array(buffer,p+4,Math.min(size-2,32)))
   if(label.includes('adobe.com/xap'))out.xmp=true
   if(label.startsWith('Exif\0\0')){
    out.exif=true
    const view=new DataView(buffer,p+10,size-8),little=view.getUint16(0)===0x4949
    const u16=i=>view.getUint16(i,little),u32=i=>view.getUint32(i,little)
    if(u16(2)!==42)throw Error('Invalid EXIF structure.')
    function read(offset,nested=false){
     const count=u16(offset)
     if(count>1024)throw Error('EXIF directory too large.')
     for(let n=0;n<count;n++){
      const i=offset+2+n*12,id=u16(i),len=u32(i+4)
      if(id===34853)out.gpsDirectory=true
      if(id===34665&&!nested)read(u32(i+8),true)
      const key=({271:'make',272:'camera',305:'software',306:'modified',315:'artist',36867:'captured',42033:'serial'})[id]
      if(key&&u16(i+2)===2&&len>0&&len<1024){
       const start=len<=4?i+8:u32(i+8)
       if(start+len>view.byteLength)throw Error('Broken EXIF field.')
       out[key]=new TextDecoder().decode(new Uint8Array(buffer,p+10+start,len)).replace(/\0/g,'')
      }
     }
    }
    read(u32(4))
   }
  }
  p=end
 }
 out.advice=out.gpsDirectory?'GPS metadata detected. Remove location data before sharing.':'No EXIF GPS pointer found. Other metadata and visible details can still reveal location.'
 return out
}
const tool={
 sample:'Synthetic JPEG header with a camera tag and GPS pointer',
 run:async(_,files)=>inspectJPEG(files.length?await files[0].arrayBuffer():Uint8Array.from('ffd8ffe1003445786966000049492a00080000000200100102000400000043414d0025880400010000002600000000000000000000000000ffd9'.match(/../g),x=>parseInt(x,16)).buffer)
}
