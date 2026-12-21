// User approved corrected match 66 after independent replay of 30 hands.
import { HAND_ARCHIVES } from "./match-hand-archive.js";
import { calculateHandSettlement } from "./hand-settlement.js";
export const APPROVED_MATCH66_SCORES=Object.freeze({P001:37,P002:-25,P003:1,P004:-13,P005:0});
export function approvedMatch66(){
 const archive=HAND_ARCHIVES.MOAP0066, calc=calculateHandSettlement(archive);
 if(!calc.complete||!calc.conservation||!Object.entries(APPROVED_MATCH66_SCORES).every(([id,v])=>calc.totals[id]===v))throw Error("Match 66 approved ledger mismatch");
 return {scores:APPROVED_MATCH66_SCORES,netDirections:calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})))};
}
// Apply after official ID normalization, before ANY derived stats.
// Guard with the original or approved exact five-player score signature;
// do not accidentally apply to a differently numbered source game.
export function applyApprovedMatch66(db){
 const m=db.matches.find(r=>r.id==="MOAP0066");
 if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch66(),old=HAND_ARCHIVES.MOAP0066.officialScores;
 const rows=db.results.filter(r=>r.match_id===m.id);
 const matchesScores=target=>rows.length===5&&Object.keys(target).every(id=>rows.filter(r=>r.player_id===id&&!r.is_absent&&r.score!=null&&Number(r.score)===target[id]).length===1);
 if(!matchesScores(old)&&!matchesScores(approved.scores))return db;
 const previous=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...previous.get(r.fromPlayerId+"|"+r.toPlayerId),id:previous.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),results:db.results.map(row=>row.match_id===m.id?{...row,score:approved.scores[row.player_id],is_mvp:row.player_id==="P001"}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}

// Match 67: approved 2026-12-08 after independent 37-hand replay.
// Keep database source rows intact; correct the normalized runtime view only.
export const APPROVED_MATCH67_SCORES=Object.freeze({P001:13,P003:-12,P004:66,P005:-67});
export function approvedMatch67(){
 const archive=HAND_ARCHIVES.MOAP0067,calc=calculateHandSettlement(archive);
 if(!calc.complete||!calc.conservation||calc.directions.totalEat!==373||!Object.entries(APPROVED_MATCH67_SCORES).every(([id,v])=>calc.totals[id]===v))throw Error("Match 67 approved ledger mismatch");
 return {scores:APPROVED_MATCH67_SCORES,netDirections:calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})))};
}
export function approvedHandMatch(id){return id==="MOAP0066"?approvedMatch66():id==="MOAP0067"?approvedMatch67():id==="MOAP0068"?approvedMatch68():id==="MOAP0069"?approvedMatch69():id==="MOAP0070"?approvedMatch70():id==="MOAP0071"?approvedMatch71():id==="MOAP0072"?approvedMatch72():id==="MOAP0073"?approvedMatch73():Object.hasOwn(LATE_EXPECTED,id)?approvedLateMatch(id):null;}
export function applyApprovedMatch67(db){
 const m=db.matches.find(r=>r.id==="MOAP0067");
 if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch67(),old=HAND_ARCHIVES.MOAP0067.officialScores;
 const rows=db.results.filter(r=>r.match_id===m.id), active=rows.filter(r=>!r.is_absent);
 const same=target=>active.length===4&&Object.entries(target).every(([id,v])=>active.filter(r=>r.player_id===id&&r.score!=null&&String(r.score).trim()!==""&&Number(r.score)===v).length===1)&&rows.every(r=>!r.is_absent||r.player_id==="P002")&&rows.length<=5;
 if(!same(old)&&!same({P001:13,P003:-11,P004:65,P005:-67})&&!same(approved.scores))return db;
 const prev=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...prev.get(r.fromPlayerId+"|"+r.toPlayerId),id:prev.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),results:db.results.map(row=>row.match_id===m.id&&Object.hasOwn(approved.scores,row.player_id)?{...row,score:approved.scores[row.player_id],is_mvp:row.player_id==="P004"}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}

// Match 68: user-approved 33-hand settlement, independently derived from the source notes.
export const APPROVED_MATCH68_SCORES=Object.freeze({P001:18,P003:27,P004:7,P005:-52});
export function approvedMatch68(){
 const archive=HAND_ARCHIVES.MOAP0068,calc=calculateHandSettlement(archive);
 const expectedEat={P001:[91,73],P003:[85,58],P004:[67,60],P005:[34,86]};
 const directionsMatch=calc?.directions?.players?.every(p=>p.eat===expectedEat[p.id]?.[0]&&p.eaten===expectedEat[p.id]?.[1]);
 if(!calc?.complete||!calc.conservation||calc.directions.totalEat!==277||calc.directions.totalEaten!==277||!directionsMatch||!Object.entries(APPROVED_MATCH68_SCORES).every(([id,v])=>calc.totals[id]===v))throw Error("Match 68 approved ledger mismatch");
 return {scores:APPROVED_MATCH68_SCORES,netDirections:calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})))};
}

export function applyApprovedMatch68(db){
 const m=db.matches.find(r=>r.id==="MOAP0068");
 if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch68(),old=HAND_ARCHIVES.MOAP0068.officialScores;
 const rows=db.results.filter(r=>r.match_id===m.id),active=rows.filter(r=>!r.is_absent);
 const same=target=>active.length===4&&Object.entries(target).every(([id,v])=>active.filter(r=>r.player_id===id&&r.score!=null&&String(r.score).trim()!==""&&Number(r.score)===v).length===1)&&rows.every(r=>!r.is_absent||r.player_id==="P002")&&rows.length<=5;
 if(!same(old)&&!same(approved.scores))return db;
 const prev=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...prev.get(r.fromPlayerId+"|"+r.toPlayerId),id:prev.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),results:db.results.map(row=>row.match_id===m.id&&Object.hasOwn(approved.scores,row.player_id)?{...row,score:approved.scores[row.player_id],is_mvp:row.player_id==="P003"}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}

 // Match 69: user-approved 31-hand ledger; preserve original result rows.
export const APPROVED_MATCH69_SCORES=Object.freeze({P001:63,P003:-22,P004:-2,P005:-39});
export function approvedMatch69(){
 const calc=calculateHandSettlement(HAND_ARCHIVES.MOAP0069);
 const expectedEat={P001:[113,50],P003:[63,85],P004:[65,67],P005:[56,95]};
 const expectedNet=[[0,28,15,20],[-28,0,-7,13],[-15,7,0,6],[-20,-13,-6,0]];
 if(!calc?.complete||!calc.conservation||calc.directions.totalEat!==297||calc.directions.totalEaten!==297||!calc.directions.players.every(p=>p.eat===expectedEat[p.id]?.[0]&&p.eaten===expectedEat[p.id]?.[1])||!Object.entries(APPROVED_MATCH69_SCORES).every(([id,v])=>calc.totals[id]===v)||!calc.ids.every((a,i)=>calc.ids.every((b,j)=>i===j||calc.directions.net.get(a+"|"+b)===expectedNet[i][j])))throw Error("Match 69 approved ledger mismatch");
 return {scores:APPROVED_MATCH69_SCORES,netDirections:calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})))};
}
export function applyApprovedMatch69(db){
 const m=db.matches.find(r=>r.id==="MOAP0069");
 if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch69();
 const rows=db.results.filter(r=>r.match_id===m.id),active=rows.filter(r=>!r.is_absent);
 const same=active.length===4&&Object.entries(approved.scores).every(([id,v])=>active.filter(r=>r.player_id===id&&r.score!=null&&String(r.score).trim()!==""&&Number(r.score)===v).length===1)&&rows.every(r=>!r.is_absent||r.player_id==="P002")&&rows.length<=5;
 if(!same)return db;
 const prev=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...prev.get(r.fromPlayerId+"|"+r.toPlayerId),id:prev.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}

export const APPROVED_MATCH70_SCORES=Object.freeze({P001:44,P002:-27,P003:1,P004:-18});
export function approvedMatch70(){
 const archive=HAND_ARCHIVES.MOAP0070,calc=calculateHandSettlement(archive);
 const expectedEat={P001:[129,85],P002:[68,95],P003:[84,83],P004:[70,88]};
 if(!calc?.complete||!calc.conservation||calc.balancedHands!==33||calc.directions.totalEat!==351||calc.directions.totalEaten!==351||!calc.directions.players.every(p=>p.eat===expectedEat[p.id]?.[0]&&p.eaten===expectedEat[p.id]?.[1])||!Object.entries(APPROVED_MATCH70_SCORES).every(([id,v])=>calc.totals[id]===v)||!archive.officialDirections.every(r=>calc.directions.net.get(r.fromPlayerId+"|"+r.toPlayerId)===r.points))throw Error("Match 70 approved ledger mismatch");
 return {scores:APPROVED_MATCH70_SCORES,netDirections:calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})))};
}
export function applyApprovedMatch70(db){
 const m=db.matches.find(r=>r.id==="MOAP0070");
 if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch70();
 const rows=db.results.filter(r=>r.match_id===m.id),active=rows.filter(r=>!r.is_absent);
 const same=active.length===4&&Object.entries(approved.scores).every(([id,v])=>active.filter(r=>r.player_id===id&&r.score!=null&&String(r.score).trim()!==""&&Number(r.score)===v).length===1)&&rows.every(r=>!r.is_absent||r.player_id==="P005")&&rows.length<=5;
 if(!same)return db;
 const prev=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...prev.get(r.fromPlayerId+"|"+r.toPlayerId),id:prev.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}

export const APPROVED_MATCH71_SCORES=Object.freeze({P001:-52,P003:9,P004:31,P005:12});
export function approvedMatch71(){
 const calc=calculateHandSettlement(HAND_ARCHIVES.MOAP0071);
 const expectedEat={P001:[43,95],P003:[86,77],P004:[101,70],P005:[75,63]};
 const expectedNet=[[0,-9,-28,-15],[9,0,-4,4],[28,4,0,-1],[15,-4,1,0]];
 if(!calc?.complete||!calc.conservation||calc.balancedHands!==33||calc.directions.totalEat!==305||calc.directions.totalEaten!==305||!calc.directions.players.every(p=>p.eat===expectedEat[p.id]?.[0]&&p.eaten===expectedEat[p.id]?.[1])||!Object.entries(APPROVED_MATCH71_SCORES).every(([id,v])=>calc.totals[id]===v)||!calc.ids.every((a,i)=>calc.ids.every((b,j)=>i===j||calc.directions.net.get(a+"|"+b)===expectedNet[i][j])))throw Error("Match 71 approved ledger mismatch");
 return {scores:APPROVED_MATCH71_SCORES,netDirections:calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})))};
}
export function applyApprovedMatch71(db){
 const m=db.matches.find(r=>r.id==="MOAP0071");
 if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch71(),old=HAND_ARCHIVES.MOAP0071.officialScores;
 const rows=db.results.filter(r=>r.match_id===m.id),active=rows.filter(r=>!r.is_absent);
 const same=target=>active.length===4&&Object.entries(target).every(([id,v])=>active.filter(r=>r.player_id===id&&r.score!=null&&String(r.score).trim()!==""&&Number(r.score)===v).length===1)&&rows.every(r=>!r.is_absent||r.player_id==="P002")&&rows.length<=5;
 if(!same(old)&&!same(approved.scores))return db;
 const prev=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...prev.get(r.fromPlayerId+"|"+r.toPlayerId),id:prev.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),results:db.results.map(row=>row.match_id===m.id&&Object.hasOwn(approved.scores,row.player_id)?{...row,score:approved.scores[row.player_id],is_mvp:row.player_id==="P004"}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}

export const APPROVED_MATCH72_SCORES=Object.freeze({P001:-5,P002:36,P003:10,P005:-41});
const netRows=calc=>calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})));
function requireLedger(calc,expected,handCount,eat,net){
 if(!calc?.complete||!calc.conservation||calc.balancedHands!==handCount||calc.directions.totalEat!==eat||calc.directions.totalEaten!==eat||!Object.entries(expected).every(([id,v])=>calc.totals[id]===v)||!calc.ids.every((a,i)=>calc.ids.every((b,j)=>i===j||calc.directions.net.get(a+"|"+b)===net[i][j])))throw Error("Approved ledger mismatch");
 return {scores:expected,netDirections:netRows(calc)};
}
export function approvedMatch72(){
 return requireLedger(calculateHandSettlement(HAND_ARCHIVES.MOAP0072),APPROVED_MATCH72_SCORES,33,289,[[0,-14,-5,14],[14,0,9,13],[5,-9,0,14],[-14,-13,-14,0]]);
}
export function approvedMatch73(){
 const archive=HAND_ARCHIVES.MOAP0073;
 for(const [key,count,eat] of [["first_half",40,383],["second_half",31,281]]){
  const a=archive.segments[key],c=calculateHandSettlement(a);
  if(!c.complete||!c.conservation||c.balancedHands!==count||c.directions.totalEat!==eat||!Object.entries(a.officialScores).every(([id,v])=>c.totals[id]===v)||!a.officialDirections.every(r=>c.directions.net.get(r.fromPlayerId+"|"+r.toPlayerId)===r.points))throw Error("Peak half mismatch "+key);
 }
 const calc=calculateHandSettlement(archive);
 if(!calc.complete||!calc.conservation||calc.balancedHands!==71||calc.directions.totalEat!==664||!Object.entries(archive.officialScores).every(([id,v])=>calc.totals[id]===v)||!archive.officialDirections.every(r=>calc.directions.net.get(r.fromPlayerId+"|"+r.toPlayerId)===r.points))throw Error("Peak full mismatch");
 return {scores:archive.officialScores,netDirections:netRows(calc)};
}
function sameApprovedScores(rows,target,absent){
 const active=rows.filter(r=>!r.is_absent);
 return active.length===Object.keys(target).length&&Object.entries(target).every(([id,v])=>active.filter(r=>r.player_id===id&&r.score!=null&&String(r.score).trim()!==""&&Number(r.score)===v).length===1)&&rows.every(r=>!r.is_absent||r.player_id===absent)&&rows.length<=5;
}
function applyNewLedger(db,m,approved,mvp){
 const prev=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...prev.get(r.fromPlayerId+"|"+r.toPlayerId),id:prev.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),results:db.results.map(row=>row.match_id===m.id&&Object.hasOwn(approved.scores,row.player_id)?{...row,score:approved.scores[row.player_id],is_mvp:row.player_id===mvp}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}
export function applyApprovedMatch72(db){
 const m=db.matches.find(r=>r.id==="MOAP0072");if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch72(),rows=db.results.filter(r=>r.match_id===m.id);
 if(!sameApprovedScores(rows,HAND_ARCHIVES.MOAP0072.officialScores,"P004")&&!sameApprovedScores(rows,approved.scores,"P004"))return db;
 return applyNewLedger(db,m,approved,"P002");
}
export function applyApprovedMatch73(db,segments=[]){
 const m=db.matches.find(r=>r.id==="MOAP0073");if(!m||m.status!=="official"||!m.isSplitSession||m.sourceMatchIds?.join("|")!=="MOAP0074|MOAP0075")return db;
 const archive=HAND_ARCHIVES.MOAP0073,approved=approvedMatch73();
 const rows=db.results.filter(r=>r.match_id===m.id);
 if(!sameApprovedScores(rows,approved.scores,null)&&!sameApprovedScores(rows,archive.priorConfirmedScores,null))return db;
 const updates=[];
 for(const [key,a] of Object.entries(archive.segments)){
  const s=segments.find(x=>x.match_id===m.id&&x.segment_key===key);
  const matches=(scores,directions)=>s&&scores&&directions&&sameApprovedScores(s.results,scores,null)&&s.matchups.length===directions.length&&directions.every(r=>s.matchups.some(x=>x.from_player_id===r.fromPlayerId&&x.to_player_id===r.toPlayerId&&Number(x.points)===r.points));
  if(!matches(a.officialScores,a.officialDirections)&&!matches(a.priorConfirmedScores,a.priorConfirmedDirections))return db;
  const calc=calculateHandSettlement(a),newRows=netRows(calc);
  updates.push({s,results:s.results.map(r=>({...r,score:a.officialScores[r.player_id],is_mvp:a.officialScores[r.player_id]===Math.max(...Object.values(a.officialScores))})),matchups:s.matchups.map(r=>{const d=newRows.find(x=>x.fromPlayerId===r.from_player_id&&x.toPlayerId===r.to_player_id);return {...r,points:d.points,eat_points:d.eatPoints,eaten_points:d.eatenPoints};})});
 }
 for(const u of updates){u.s.results=u.results;u.s.matchups=u.matchups;}
 return applyNewLedger(db,m,approved,"P004");
}

const LATE_EXPECTED=Object.freeze({
  "MOAP0074": [
    27,
    260,
    296,
    [
      [
        0,
        15,
        18,
        32
      ],
      [
        -15,
        0,
        3,
        -8
      ],
      [
        -18,
        -3,
        0,
        -6
      ],
      [
        -32,
        8,
        6,
        0
      ]
    ]
  ],
  "MOAP0075": [
    23,
    264,
    304,
    [
      [
        0,
        -24,
        -10,
        -9,
        -7
      ],
      [
        24,
        0,
        25,
        28,
        18
      ],
      [
        10,
        -25,
        0,
        -2,
        -15
      ],
      [
        9,
        -28,
        2,
        0,
        -8
      ],
      [
        7,
        -18,
        15,
        8,
        0
      ]
    ]
  ],
  "MOAP0076": [
    29,
    313,
    369,
    [
      [
        0,
        -2,
        11,
        2,
        15
      ],
      [
        2,
        0,
        3,
        1,
        2
      ],
      [
        -11,
        -3,
        0,
        5,
        0
      ],
      [
        -2,
        -1,
        -5,
        0,
        -2
      ],
      [
        -15,
        -2,
        0,
        2,
        0
      ]
    ]
  ],
  "MOAP0077": [
    38,
    362,
    438,
    [
      [
        0,
        4,
        -14,
        25,
        29
      ],
      [
        -4,
        0,
        -8,
        10,
        11
      ],
      [
        14,
        8,
        0,
        14,
        30
      ],
      [
        -25,
        -10,
        -14,
        0,
        1
      ],
      [
        -29,
        -11,
        -30,
        -1,
        0
      ]
    ]
  ],
  "MOAP0078": [
    36,
    392,
    474,
    [
      [
        0,
        -35,
        11,
        -23
      ],
      [
        35,
        0,
        29,
        19
      ],
      [
        -11,
        -29,
        0,
        -27
      ],
      [
        23,
        -19,
        27,
        0
      ]
    ]
  ],
  "MOAP0079": [
    37,
    294,
    370,
    [
      [
        0,
        4,
        1,
        -4,
        -4
      ],
      [
        -4,
        0,
        1,
        -14,
        0
      ],
      [
        -1,
        -1,
        0,
        -24,
        1
      ],
      [
        4,
        14,
        24,
        0,
        -11
      ],
      [
        4,
        0,
        -1,
        11,
        0
      ]
    ]
  ],
  "MOAP0080": [
    33,
    298,
    402,
    [
      [
        0,
        -18,
        8,
        8
      ],
      [
        18,
        0,
        17,
        19
      ],
      [
        -8,
        -17,
        0,
        12
      ],
      [
        -8,
        -19,
        -12,
        0
      ]
    ]
  ],
  "MOAP0081": [37,339,385,[[0,-6,13,13],[6,0,46,39],[-13,-46,0,12],[-13,-39,-12,0]]],
  "MOAP0082": [37,264,336,[[0,-8,6,8],[8,0,10,2],[-6,-10,0,-2],[-8,-2,2,0]]]
});

export function approvedLateMatch(id){
 const archive=HAND_ARCHIVES[id],[count,eat,gross,net]=LATE_EXPECTED[id];
 const calc=calculateHandSettlement(archive);
 const scores=Object.fromEntries(calc.ids.map((p,i)=>[p,net[i].reduce((a,b)=>a+b,0)]));
 if(calc.hands.flatMap(h=>h.transfers).reduce((s,e)=>s+e.points,0)!==gross)throw Error("Gross ledger mismatch "+id);
 return requireLedger(calc,scores,count,eat,net);
}
export function applyApprovedLateMatches(db){
 for(const id of Object.keys(LATE_EXPECTED)){
  const m=db.matches.find(r=>r.id===id);if(!m||m.status!=="official"||m.isSplitSession)continue;
  const archive=HAND_ARCHIVES[id],approved=approvedLateMatch(id),rows=db.results.filter(r=>r.match_id===id);
  if(id==="MOAP0081"&&(String(m.match_date).slice(0,10)!==archive.date||m.season_id!=="S3"||m.match_type!=="四人局"))continue;
  if(id==="MOAP0082"&&m.match_type!=="四人局")continue;
  const absent=["P001","P002","P003","P004","P005"].find(p=>!Object.hasOwn(approved.scores,p))??null;
  const directions=(db.matchups||[]).filter(r=>r.match_id===id);
  const matches=target=>directions.length===target.length&&target.every(t=>directions.filter(r=>r.from_player_id===t.fromPlayerId&&r.to_player_id===t.toPlayerId&&Number(r.points)===t.points).length===1);
  const old=sameApprovedScores(rows,archive.officialScores,absent)&&matches(archive.officialDirections);
  const current=sameApprovedScores(rows,approved.scores,absent)&&matches(approved.netDirections);
  const prior=id==="MOAP0081"&&sameApprovedScores(rows,archive.priorConfirmedScores,absent)&&matches(archive.priorConfirmedDirections);
  if(!old&&!current&&!prior)continue;
  const mvp=Object.entries(approved.scores).sort((a,b)=>b[1]-a[1])[0][0];
  db=applyNewLedger(db,m,approved,mvp);
  if(id==="MOAP0081")db={...db,matches:db.matches.map(row=>row.id===id?{...row,venue:MATCH81_VENUE}:row)};
 }
 return db;
}

const MATCH81_VENUE = "拾贰茶铺（SM店）";

// Confirmed match 81 entry is available only after the preceding official match is synchronized.
export function confirmedMatch81Draft(matches){
 const id="MOAP0081",archive=HAND_ARCHIVES[id];
 if(!Array.isArray(matches)||matches.length!==80||!matches.every(m=>m.status==="official")||!matches.some(m=>m.matchId==="MOAP0080"&&m.season==="S3")||matches.some(m=>m.matchId===id||!m.date||m.date>=archive.date)||new Set(matches.map(m=>m.matchId)).size!==80||!Array.from({length:80},(_,i)=>"MOAP"+String(i+1).padStart(4,"0")).every(id=>matches.some(m=>m.matchId===id)))return null;
 const a=approvedHandMatch(id),ids=["P001","P002","P003","P004","P005"];
 return {season:"S3",date:archive.date,type:"四人局",venue:MATCH81_VENUE,checked:Object.fromEntries(ids.map(p=>[p,Object.hasOwn(a.scores,p)])),scores:Object.fromEntries(ids.map(p=>[p,Object.hasOwn(a.scores,p)?String(a.scores[p]):""])),cells:Object.fromEntries(a.netDirections.map(r=>[r.fromPlayerId+"|"+r.toPlayerId,String(r.points)]))};
}
