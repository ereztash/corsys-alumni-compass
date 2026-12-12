// A decision summary never promotes self-report or a candidate to verified evidence.
export const decisionChoices=Object.freeze({check:"יש בסיס לבדוק את הכיוון",revise:"אני רוצה לשנות או לדייק את הכיוון",hold:"עדיין אין מספיק מידע להחליט",stop:"הכיוון אינו מתאים לי כרגע"});
export function decisionSnapshot(j,evidence="",hasBuyer=false){
 const clean=v=>String(v??"").trim();
 const direction=clean(j.deliverable);
 const basis=clean(evidence);
 const pain=clean(j.pain);
 const buyer=hasBuyer?clean(j.buyer):"";
 let limit=!basis?"חסר מקרה שמראה מה כבר עשיתם בעצמכם.":!buyer||!pain?"חסר מידע על מי עשוי להפיק ערך ומה ישתנה עבורו.":!["asked","paid"].includes(j.demand)?"טרם דווחה בקשת עזרה או רכישה מצד קונה.":"דיווחתם על סימן לצורך בעבר; התאמה ונכונות לשלם על הכיוון הנוכחי עדיין אינן מאומתות.";
 return {direction,evidence:basis,buyer,pain,limit};
}
export function decisionText(s,choice){
 if(!Object.hasOwn(decisionChoices,choice))throw new Error("Choose a decision before saving");
 return ["הכיוון שלי: "+s.direction,"ההכרעה שלי: "+decisionChoices[choice],"בסיס מהניסיון (דיווח עצמי): "+(s.evidence||"טרם תואר"),s.buyer?"קהל אפשרי: "+s.buyer:"",s.pain?"מצב אפשרי לשיפור: "+s.pain:"","מה עוד צריך לברר: "+s.limit,"השערה לבדיקה, לא אימות ביקוש, יכולת אספקה או הכנסה."].filter(Boolean).join("\n\n");
}
