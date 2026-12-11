// Explicit month-end approvals only. Each entry is tied to the exact official
// match evidence and decision reviewed for that month.
// { "YYYY-MM": { policyVersion, confirmedAt, winnerId, evidence } }
// Use winnerId: null to confirm a month with no award.
// H004 V2: replayed from previously confirmed, unchanged match evidence on 2026-12-01.
// 2026-12-11: re-confirmed Aug, Sep and Nov after approved hand-ledger score corrections.
// Original award holders and H004 V2 criteria remain unchanged.
export const MONTHLY_HONOR_CONFIRMATIONS = Object.freeze({
  "2024-04": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P003",
    "evidence": "[[\"MOAP0001\",\"2024-04-03\",\"S1\",1,\"四人局\",[\"MOAP0001\"],[[\"P001\",-9,false,false],[\"P002\",null,true,false],[\"P003\",1,false,false],[\"P004\",21,false,true],[\"P005\",-13,false,false]]],[\"MOAP0002\",\"2024-04-13\",\"S1\",2,\"五人局\",[\"MOAP0002\"],[[\"P001\",3,false,false],[\"P002\",22,false,true],[\"P003\",-7,false,false],[\"P004\",17,false,false],[\"P005\",-35,false,false]]],[\"MOAP0003\",\"2024-04-20\",\"S1\",3,\"四人局\",[\"MOAP0003\"],[[\"P001\",12,false,false],[\"P002\",-12,false,false],[\"P003\",17,false,true],[\"P004\",-17,false,false],[\"P005\",null,true,false]]],[\"MOAP0004\",\"2024-04-27\",\"S1\",4,\"四人局\",[\"MOAP0004\"],[[\"P001\",9,false,false],[\"P002\",null,true,false],[\"P003\",47,false,true],[\"P004\",-41,false,false],[\"P005\",-15,false,false]]]]"
  },
  "2024-05": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P004",
    "evidence": "[[\"MOAP0005\",\"2024-05-03\",\"S1\",5,\"五人局\",[\"MOAP0005\"],[[\"P001\",-6,false,false],[\"P002\",-25,false,false],[\"P003\",14,false,true],[\"P004\",5,false,false],[\"P005\",12,false,false]]],[\"MOAP0006\",\"2024-05-16\",\"S1\",6,\"五人局\",[\"MOAP0006\"],[[\"P001\",23,false,true],[\"P002\",18,false,false],[\"P003\",-12,false,false],[\"P004\",-6,false,false],[\"P005\",-23,false,false]]],[\"MOAP0007\",\"2024-05-25\",\"S1\",7,\"五人局\",[\"MOAP0007\"],[[\"P001\",15,false,false],[\"P002\",-26,false,false],[\"P003\",-7,false,false],[\"P004\",27,false,true],[\"P005\",-9,false,false]]],[\"MOAP0008\",\"2024-05-31\",\"S1\",8,\"四人局\",[\"MOAP0008\"],[[\"P001\",2,false,false],[\"P002\",-31,false,false],[\"P003\",-22,false,false],[\"P004\",51,false,true],[\"P005\",null,true,false]]]]"
  },
  "2024-08": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P001",
    "evidence": "[[\"MOAP0013\",\"2024-08-09\",\"S1\",13,\"五人局\",[\"MOAP0013\"],[[\"P001\",75,false,true],[\"P002\",-45,false,false],[\"P003\",-29,false,false],[\"P004\",33,false,false],[\"P005\",-34,false,false]]],[\"MOAP0014\",\"2024-08-15\",\"S1\",14,\"四人局\",[\"MOAP0014\"],[[\"P001\",-29,false,false],[\"P002\",null,true,false],[\"P003\",52,false,true],[\"P004\",13,false,false],[\"P005\",-36,false,false]]],[\"MOAP0015\",\"2024-08-23\",\"S1\",15,\"五人局\",[\"MOAP0015\"],[[\"P001\",-41,false,false],[\"P002\",45,false,true],[\"P003\",-31,false,false],[\"P004\",21,false,false],[\"P005\",6,false,false]]]]"
  },
  "2024-09": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P004",
    "evidence": "[[\"MOAP0016\",\"2024-09-03\",\"S1\",16,\"五人局\",[\"MOAP0016\"],[[\"P001\",-34,false,false],[\"P002\",40,false,false],[\"P003\",-60,false,false],[\"P004\",3,false,false],[\"P005\",51,false,true]]],[\"MOAP0017\",\"2024-09-12\",\"S1\",17,\"五人局\",[\"MOAP0017\"],[[\"P001\",-40,false,false],[\"P002\",16,false,false],[\"P003\",25,false,false],[\"P004\",32,false,true],[\"P005\",-33,false,false]]],[\"MOAP0018\",\"2024-09-19\",\"S1\",18,\"四人局\",[\"MOAP0018\"],[[\"P001\",-43,false,false],[\"P002\",-4,false,false],[\"P003\",30,false,true],[\"P004\",17,false,false],[\"P005\",null,true,false]]]]"
  },
  "2024-10": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P001",
    "evidence": "[[\"MOAP0019\",\"2024-10-01\",\"S1\",19,\"四人局\",[\"MOAP0019\"],[[\"P001\",-5,false,false],[\"P002\",85,false,true],[\"P003\",-26,false,false],[\"P004\",null,true,false],[\"P005\",-54,false,false]]],[\"MOAP0020\",\"2024-10-06\",\"S1\",20,\"四人局\",[\"MOAP0020\"],[[\"P001\",101,false,true],[\"P002\",null,true,false],[\"P003\",-35,false,false],[\"P004\",-40,false,false],[\"P005\",-26,false,false]]],[\"MOAP0021\",\"2024-10-17\",\"S1\",21,\"四人局\",[\"MOAP0021\"],[[\"P001\",21,false,false],[\"P002\",null,true,false],[\"P003\",35,false,true],[\"P004\",-26,false,false],[\"P005\",-30,false,false]]],[\"MOAP0022\",\"2024-10-30\",\"S1\",22,\"四人局\",[\"MOAP0022\"],[[\"P001\",-44,false,false],[\"P002\",31,false,false],[\"P003\",-26,false,false],[\"P004\",39,false,true],[\"P005\",null,true,false]]]]"
  },
  "2024-11": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P003",
    "evidence": "[[\"MOAP0023\",\"2024-11-05\",\"S1\",23,\"五人局\",[\"MOAP0023\"],[[\"P001\",9,false,false],[\"P002\",37,false,true],[\"P003\",6,false,false],[\"P004\",-26,false,false],[\"P005\",-26,false,false]]],[\"MOAP0024\",\"2024-11-14\",\"S1\",24,\"四人局\",[\"MOAP0024\"],[[\"P001\",-23,false,false],[\"P002\",-20,false,false],[\"P003\",70,false,true],[\"P004\",-27,false,false],[\"P005\",null,true,false]]],[\"MOAP0025\",\"2024-11-20\",\"S1\",25,\"五人局\",[\"MOAP0025\"],[[\"P001\",20,false,false],[\"P002\",-10,false,false],[\"P003\",32,false,true],[\"P004\",-26,false,false],[\"P005\",-16,false,false]]]]"
  },
  "2025-03": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P002",
    "evidence": "[[\"MOAP0028\",\"2025-03-07\",\"S2\",2,\"四人局\",[\"MOAP0028\"],[[\"P001\",8,false,true],[\"P002\",3,false,false],[\"P003\",2,false,false],[\"P004\",-13,false,false],[\"P005\",null,true,false]]],[\"MOAP0029\",\"2025-03-21\",\"S2\",3,\"五人局\",[\"MOAP0029\"],[[\"P001\",-15,false,false],[\"P002\",-15,false,false],[\"P003\",7,false,false],[\"P004\",24,false,true],[\"P005\",-1,false,false]]],[\"MOAP0030\",\"2025-03-27\",\"S2\",4,\"四人局\",[\"MOAP0030\"],[[\"P001\",-7,false,false],[\"P002\",null,true,false],[\"P003\",30,false,true],[\"P004\",14,false,false],[\"P005\",-37,false,false]]],[\"MOAP0031\",\"2025-03-31\",\"S2\",5,\"四人局\",[\"MOAP0031\"],[[\"P001\",-12,false,false],[\"P002\",24,false,true],[\"P003\",-9,false,false],[\"P004\",-3,false,false],[\"P005\",null,true,false]]]]"
  },
  "2025-05": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P003",
    "evidence": "[[\"MOAP0034\",\"2025-05-04\",\"S2\",8,\"四人局\",[\"MOAP0034\"],[[\"P001\",-18,false,false],[\"P002\",null,true,false],[\"P003\",27,false,true],[\"P004\",9,false,false],[\"P005\",-18,false,false]]],[\"MOAP0035\",\"2025-05-17\",\"S2\",9,\"四人局\",[\"MOAP0035\"],[[\"P001\",10,false,false],[\"P002\",null,true,false],[\"P003\",-38,false,false],[\"P004\",19,false,true],[\"P005\",9,false,false]]],[\"MOAP0036\",\"2025-05-21\",\"S2\",10,\"四人局\",[\"MOAP0036\"],[[\"P001\",-19,false,false],[\"P002\",31,false,true],[\"P003\",-26,false,false],[\"P004\",14,false,false],[\"P005\",null,true,false]]]]"
  },
  "2025-11": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P001",
    "evidence": "[[\"MOAP0043\",\"2025-11-12\",\"S2\",17,\"五人局\",[\"MOAP0044\"],[[\"P001\",35,false,true],[\"P002\",30,false,false],[\"P003\",21,false,false],[\"P004\",-9,false,false],[\"P005\",-77,false,false]]],[\"MOAP0044\",\"2025-11-20\",\"S2\",18,\"四人局\",[\"MOAP0045\"],[[\"P001\",73,false,true],[\"P002\",null,true,false],[\"P003\",-24,false,false],[\"P004\",-9,false,false],[\"P005\",-40,false,false]]],[\"MOAP0045\",\"2025-11-27\",\"S2\",19,\"四人局\",[\"MOAP0046\"],[[\"P001\",14,false,false],[\"P002\",-31,false,false],[\"P003\",-33,false,false],[\"P004\",50,false,true],[\"P005\",null,true,false]]]]"
  },
  "2026-03": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P001",
    "evidence": "[[\"MOAP0050\",\"2026-03-06\",\"S3\",3,\"四人局\",[\"MOAP0051\"],[[\"P001\",42,false,true],[\"P002\",34,false,false],[\"P003\",-35,false,false],[\"P004\",-41,false,false],[\"P005\",null,true,false]]],[\"MOAP0051\",\"2026-03-19\",\"S3\",4,\"五人局\",[\"MOAP0052\"],[[\"P001\",-48,false,false],[\"P002\",26,false,true],[\"P003\",-3,false,false],[\"P004\",4,false,false],[\"P005\",21,false,false]]],[\"MOAP0052\",\"2026-03-27\",\"S3\",5,\"五人局\",[\"MOAP0053\"],[[\"P001\",28,false,true],[\"P002\",16,false,false],[\"P003\",-15,false,false],[\"P004\",-1,false,false],[\"P005\",-28,false,false]]]]"
  },
  "2026-04": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P001",
    "evidence": "[[\"MOAP0053\",\"2026-04-09\",\"S3\",6,\"五人局\",[\"MOAP0054\"],[[\"P001\",16,false,true],[\"P002\",-10,false,false],[\"P003\",15,false,false],[\"P004\",-17,false,false],[\"P005\",-4,false,false]]],[\"MOAP0054\",\"2026-04-23\",\"S3\",7,\"四人局\",[\"MOAP0055\"],[[\"P001\",76,false,true],[\"P002\",7,false,false],[\"P003\",-32,false,false],[\"P004\",null,true,false],[\"P005\",-51,false,false]]],[\"MOAP0055\",\"2026-04-30\",\"S3\",8,\"五人局\",[\"MOAP0056\"],[[\"P001\",1,false,false],[\"P002\",-7,false,false],[\"P003\",-13,false,false],[\"P004\",46,false,true],[\"P005\",-27,false,false]]]]"
  },
  "2026-05": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P003",
    "evidence": "[[\"MOAP0056\",\"2026-05-07\",\"S3\",9,\"四人局\",[\"MOAP0057\"],[[\"P001\",24,false,true],[\"P002\",16,false,false],[\"P003\",11,false,false],[\"P004\",null,true,false],[\"P005\",-51,false,false]]],[\"MOAP0057\",\"2026-05-13\",\"S3\",10,\"五人局\",[\"MOAP0058\"],[[\"P001\",49,false,true],[\"P002\",33,false,false],[\"P003\",-34,false,false],[\"P004\",-24,false,false],[\"P005\",-24,false,false]]],[\"MOAP0058\",\"2026-05-27\",\"S3\",11,\"四人局\",[\"MOAP0059\"],[[\"P001\",-51,false,false],[\"P002\",-4,false,false],[\"P003\",69,false,true],[\"P004\",-14,false,false],[\"P005\",null,true,false]]]]"
  },
  "2026-06": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P001",
    "evidence": "[[\"MOAP0059\",\"2026-06-03\",\"S3\",12,\"四人局\",[\"MOAP0060\"],[[\"P001\",38,false,true],[\"P002\",-26,false,false],[\"P003\",-10,false,false],[\"P004\",null,true,false],[\"P005\",-2,false,false]]],[\"MOAP0060\",\"2026-06-12\",\"S3\",13,\"五人局\",[\"MOAP0061\"],[[\"P001\",33,false,true],[\"P002\",-13,false,false],[\"P003\",-21,false,false],[\"P004\",-2,false,false],[\"P005\",3,false,false]]],[\"MOAP0061\",\"2026-06-25\",\"S3\",14,\"四人局\",[\"MOAP0062\"],[[\"P001\",11,false,false],[\"P002\",22,false,true],[\"P003\",10,false,false],[\"P004\",-43,false,false],[\"P005\",null,true,false]]]]"
  },
  "2026-07": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-01",
    "winnerId": "P004",
    "evidence": "[[\"MOAP0062\",\"2026-07-03\",\"S3\",15,\"四人局\",[\"MOAP0063\"],[[\"P001\",-71,false,false],[\"P002\",-49,false,false],[\"P003\",30,false,false],[\"P004\",90,false,true],[\"P005\",null,true,false]]],[\"MOAP0063\",\"2026-07-10\",\"S3\",16,\"四人局\",[\"MOAP0064\"],[[\"P001\",-64,false,false],[\"P002\",null,true,false],[\"P003\",44,false,false],[\"P004\",45,false,true],[\"P005\",-25,false,false]]],[\"MOAP0064\",\"2026-07-16\",\"S3\",17,\"五人局\",[\"MOAP0065\"],[[\"P001\",-24,false,false],[\"P002\",19,false,false],[\"P003\",-47,false,false],[\"P004\",70,false,true],[\"P005\",-18,false,false]]],[\"MOAP0065\",\"2026-07-30\",\"S3\",18,\"五人局\",[\"MOAP0066\"],[[\"P001\",-12,false,false],[\"P002\",10,false,false],[\"P003\",48,false,true],[\"P004\",6,false,false],[\"P005\",-52,false,false]]]]"
  },
  "2026-08": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-11",
    "winnerId": "P001",
    "evidence": "[[\"MOAP0066\",\"2026-08-06\",\"S3\",19,\"五人局\",[\"MOAP0067\"],[[\"P001\",37,false,true],[\"P002\",-25,false,false],[\"P003\",1,false,false],[\"P004\",-13,false,false],[\"P005\",0,false,false]]],[\"MOAP0067\",\"2026-08-10\",\"S3\",20,\"四人局\",[\"MOAP0068\"],[[\"P001\",13,false,false],[\"P002\",null,true,false],[\"P003\",-12,false,false],[\"P004\",66,false,true],[\"P005\",-67,false,false]]],[\"MOAP0068\",\"2026-08-20\",\"S3\",21,\"四人局\",[\"MOAP0069\"],[[\"P001\",18,false,false],[\"P002\",null,true,false],[\"P003\",27,false,true],[\"P004\",7,false,false],[\"P005\",-52,false,false]]],[\"MOAP0069\",\"2026-08-28\",\"S3\",22,\"四人局\",[\"MOAP0070\"],[[\"P001\",63,false,true],[\"P002\",null,true,false],[\"P003\",-22,false,false],[\"P004\",-2,false,false],[\"P005\",-39,false,false]]]]"
  },
  "2026-09": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-11",
    "winnerId": "P001",
    "evidence": "[[\"MOAP0070\",\"2026-09-11\",\"S3\",23,\"四人局\",[\"MOAP0071\"],[[\"P001\",44,false,true],[\"P002\",-27,false,false],[\"P003\",1,false,false],[\"P004\",-18,false,false],[\"P005\",null,true,false]]],[\"MOAP0071\",\"2026-09-17\",\"S3\",24,\"四人局\",[\"MOAP0072\"],[[\"P001\",-52,false,false],[\"P002\",null,true,false],[\"P003\",9,false,false],[\"P004\",31,false,true],[\"P005\",12,false,false]]],[\"MOAP0072\",\"2026-09-24\",\"S3\",25,\"四人局\",[\"MOAP0073\"],[[\"P001\",-5,false,false],[\"P002\",36,false,true],[\"P003\",10,false,false],[\"P004\",null,true,false],[\"P005\",-41,false,false]]]]"
  },
  "2026-10": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-11",
    "winnerId": "P004",
    "evidence": "[[\"MOAP0073\",\"2026-10-05\",\"S3\",26,\"五人局\",[\"MOAP0074\",\"MOAP0075\"],[[\"P001\",-100,false,false],[\"P002\",45,false,false],[\"P003\",-9,false,false],[\"P004\",119,false,true],[\"P005\",-55,false,false]]],[\"MOAP0074\",\"2026-10-12\",\"S3\",27,\"四人局\",[\"MOAP0076\"],[[\"P001\",65,false,true],[\"P002\",-20,false,false],[\"P003\",-27,false,false],[\"P004\",-18,false,false],[\"P005\",null,true,false]]],[\"MOAP0075\",\"2026-10-23\",\"S3\",28,\"五人局\",[\"MOAP0077\"],[[\"P001\",-50,false,false],[\"P002\",95,false,true],[\"P003\",-32,false,false],[\"P004\",-25,false,false],[\"P005\",12,false,false]]]]"
  },
  "2026-11": {
    "policyVersion": 2,
    "confirmedAt": "2026-12-11",
    "winnerId": "P002",
    "evidence": "[[\"MOAP0076\",\"2026-11-04\",\"S3\",29,\"五人局\",[\"MOAP0078\"],[[\"P001\",26,false,true],[\"P002\",8,false,false],[\"P003\",-9,false,false],[\"P004\",-10,false,false],[\"P005\",-15,false,false]]],[\"MOAP0077\",\"2026-11-10\",\"S3\",30,\"五人局\",[\"MOAP0079\"],[[\"P001\",44,false,false],[\"P002\",9,false,false],[\"P003\",66,false,true],[\"P004\",-48,false,false],[\"P005\",-71,false,false]]],[\"MOAP0078\",\"2026-11-19\",\"S3\",31,\"四人局\",[\"MOAP0080\"],[[\"P001\",-47,false,false],[\"P002\",83,false,true],[\"P003\",-67,false,false],[\"P004\",31,false,false],[\"P005\",null,true,false]]],[\"MOAP0079\",\"2026-11-23\",\"S3\",32,\"五人局\",[\"MOAP0081\"],[[\"P001\",-3,false,false],[\"P002\",-17,false,false],[\"P003\",-25,false,false],[\"P004\",31,false,true],[\"P005\",14,false,false]]]]"
  }
});
