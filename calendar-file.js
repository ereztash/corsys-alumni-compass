// A calendar file that calendars can open (RFC 5545): real line breaks, UTC times without fractions, escaped text,
// and no line longer than 75 bytes. A Hebrew letter takes two bytes, so the description has to be folded.
const stamp=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
const plain=text=>String(text??"").replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/([,;])/g,"\\$1");
function fold(line){
 const bytes=c=>new TextEncoder().encode(c).length,out=[];let part="",size=0;
 for(const c of line){const n=bytes(c);if(size+n>75){out.push(part);part=" ";size=1;}part+=c;size+=n;}
 return [...out,part].join("\r\n");
}
export function calendarFile({start,minutes=15,title,description="",uid,now=new Date()}){
 return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//COR-SYS//Compass//HE","BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+stamp(now),"DTSTART:"+stamp(start),"DTEND:"+stamp(new Date(start.getTime()+minutes*60000)),"SUMMARY:"+plain(title),"DESCRIPTION:"+plain(description),"END:VEVENT","END:VCALENDAR",""].map(fold).join("\r\n");
}
