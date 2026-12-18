// One short link opens the whole path that is being checked, so a participant never needs a long address.
// It only opens screens. It never switches on Claude, measurement or a demo, and a flag already in the address wins,
// so ?pilot=1&econ=a, ?pilot=1&econ=b and ?pilot=1 are the three variants of the experiment.
export const PILOT_FLAGS=Object.freeze({ux:"1",profile:"1",intervention:"1",assets:"1",outcome:"1",compare:"1",demand:"1",researchDemand:"1",own:"1",econ:"c"});
export function pilotSearch(search){
 const q=new URLSearchParams(search);if(q.get("pilot")!=="1")return "";
 let added=false;for(const [k,v] of Object.entries(PILOT_FLAGS))if(!q.has(k)){q.set(k,v);added=true;}
 return added?"?"+q.toString():"";
}
// The screens read the address when they are drawn, so this has to happen while the page is loading.
if(typeof location!=="undefined"&&typeof history!=="undefined"){const next=pilotSearch(location.search);if(next)history.replaceState(history.state,"",location.pathname+next+location.hash);}
