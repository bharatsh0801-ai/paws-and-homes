// tests/api-tests.js  -  automated API tests (29 cases)
// Usage: stop the server, delete paws.db, run "npm start", then in a second terminal run "node tests/api-tests.js"
// The tests expect a fresh database (15 seeded pets). Port can be changed with: set PORT=3000
const BASE='http://localhost:' + (process.env.PORT || 3000);
const out=[];
async function call(method,path,body,headers={}){
  const r=await fetch(BASE+path,{method,headers:{'Content-Type':'application/json',...headers},body:body?JSON.stringify(body):undefined});
  let j=null; try{j=await r.json();}catch(e){}
  return {status:r.status,body:j};
}
function rec(id,name,input,expected,actual,pass){out.push({id,name,input,expected,actual,pass});}
const adopt=(o={})=>({pet:'1',fullname:'Riya Sharma',email:'riya@example.com',phone:'9876543210',age:'22',occupation:'Student',address:'12 Model Town',city:'Rewari',state:'Haryana',pincode:'123401',home:'House',ownership:'Own',experience:'Yes',pets:'No',reason:'I love dogs',care:'Daily walks and vet care',agreement:true,information:true,...o});
const A={'x-admin-key':'admin123'};
(async()=>{
  let r;
  r=await call('GET','/api/pets'); rec('T01','List all available pets','GET /api/pets','200, 15 pets',`${r.status}, ${r.body.length} pets`,r.status===200&&r.body.length===15);
  r=await call('GET','/api/pets?type=Dog'); rec('T02','Filter pets by type Dog','GET /api/pets?type=Dog','200, 5 dogs',`${r.status}, ${r.body.length} pets`,r.body.length===5&&r.body.every(p=>p.type==='Dog'));
  r=await call('GET','/api/pets?type=Cat'); rec('T03','Filter pets by type Cat','GET /api/pets?type=Cat','200, 5 cats',`${r.status}, ${r.body.length} pets`,r.body.length===5);
  r=await call('GET','/api/pets?type=Other'); rec('T04','Filter pets by type Other','GET /api/pets?type=Other','200, 5 animals',`${r.status}, ${r.body.length} pets`,r.body.length===5);
  r=await call('POST','/api/adoptions',adopt()); rec('T05','Submit valid adoption application','Valid form data, pet id 1','201, success true',`${r.status}, success ${r.body.success}`,r.status===201&&r.body.success===true);
  r=await call('POST','/api/adoptions',adopt({fullname:'',email:'a2@example.com'})); rec('T06','Adoption with empty full name','fullname = ""','400, error message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/adoptions',adopt({email:'riya.example.com',pet:'2'})); rec('T07','Adoption with invalid email','email = riya.example.com','400, invalid email message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/adoptions',adopt({phone:'abc123',pet:'2'})); rec('T08','Adoption with invalid phone','phone = abc123','400, invalid phone message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/adoptions',adopt({pincode:'1234',pet:'2'})); rec('T09','Adoption with 4-digit PIN code','pincode = 1234','400, PIN message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/adoptions',adopt({age:'17',pet:'2'})); rec('T10','Adoption by applicant under 18','age = 17','400, age message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/adoptions',adopt({agreement:false,pet:'2'})); rec('T11','Adoption without accepting agreement','agreement = false','400, agreement message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/adoptions',adopt({pet:'999'})); rec('T12','Adoption for a non-existent pet','pet = 999','404, not found',`${r.status}, "${r.body.message}"`,r.status===404);
  r=await call('POST','/api/adoptions',adopt()); rec('T13','Duplicate pending application (same email and pet)','Same data as T05','409, duplicate message',`${r.status}, "${r.body.message}"`,r.status===409);
  r=await call('POST','/api/volunteers',{name:'Aman Verma',email:'aman@example.com',phone:'9811122233',age:'20',interest:'Dog Walking',availability:'Weekends',message:'Happy to help on weekends'}); rec('T14','Submit valid volunteer application','Valid form data','201, success true',`${r.status}, success ${r.body.success}`,r.status===201);
  r=await call('POST','/api/volunteers',{name:'Kid',email:'kid@example.com',phone:'9811122233',age:'15',interest:'Cleaning',availability:'Weekdays',message:'Hi'}); rec('T15','Volunteer younger than 16','age = 15','400, age message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/donations',{name:'Neha',email:'neha@example.com',amount:'1000',purpose:'Medical Care',message:'',anonymous:false}); rec('T16','Donation with preset amount','amount = 1000','201, success true',`${r.status}, success ${r.body.success}`,r.status===201);
  r=await call('POST','/api/donations',{name:'Neha',email:'neha@example.com',amount:'Other',customamount:'750',purpose:'Shelter',anonymous:true}); rec('T17','Donation with custom amount','amount = Other, custom = 750','201, success true',`${r.status}, success ${r.body.success}`,r.status===201);
  r=await call('POST','/api/donations',{name:'Neha',email:'neha@example.com',amount:'Other',customamount:'',purpose:'Shelter'}); rec('T18','Donation "Other" with empty custom amount','custom = ""','400, amount message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/donations',{name:'Neha',email:'neha@example.com',amount:'Other',customamount:'-50',purpose:'Shelter'}); rec('T19','Donation with negative amount','custom = -50','400, amount message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('POST','/api/contact',{name:'Karan',email:'karan@example.com',phone:'',subject:'Visit timing',message:'What are the visiting hours?'}); rec('T20','Submit valid contact message','Valid form data','201, success true',`${r.status}, success ${r.body.success}`,r.status===201);
  r=await call('POST','/api/contact',{name:'Karan',email:'karan@',subject:'Hi',message:'Hello'}); rec('T21','Contact message with invalid email','email = karan@','400, invalid email message',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('GET','/api/admin/data'); rec('T22','Admin data without key','No x-admin-key header','401, wrong key',`${r.status}, "${r.body.message}"`,r.status===401);
  r=await call('GET','/api/admin/data',null,A); const d=r.body; rec('T23','Admin data with correct key','x-admin-key: admin123','200, all four record lists',`${r.status}, ${d.adoptions.length} adoption, ${d.volunteers.length} volunteer, ${d.donations.length} donations, ${d.messages.length} message`,r.status===200&&d.adoptions.length===1&&d.donations.length===2);
  const aid=d.adoptions[0].id;
  r=await call('PATCH','/api/admin/adoptions/'+aid,{status:'Approved'},A); const p1=await call('GET','/api/pets'); rec('T24','Approve an application','status = Approved','200; pet 1 removed from available list',`${r.status}; ${p1.body.length} pets available, pet 1 listed: ${p1.body.some(p=>p.id===1)}`,r.status===200&&p1.body.length===14&&!p1.body.some(p=>p.id===1));
  r=await call('POST','/api/adoptions',adopt({email:'other@example.com'})); rec('T25','Apply for an already adopted pet','pet = 1 (adopted)','409, already adopted message',`${r.status}, "${r.body.message}"`,r.status===409);
  r=await call('PATCH','/api/admin/adoptions/'+aid,{status:'Rejected'},A); const p2=await call('GET','/api/pets'); rec('T26','Reject a previously approved application','status = Rejected','200; pet 1 available again',`${r.status}; ${p2.body.length} pets available`,r.status===200&&p2.body.length===15);
  r=await call('PATCH','/api/admin/adoptions/'+aid,{status:'Done'},A); rec('T27','Invalid status value','status = Done','400, invalid status',`${r.status}, "${r.body.message}"`,r.status===400);
  r=await call('GET','/api/unknown'); rec('T28','Unknown API route','GET /api/unknown','404, route not found',`${r.status}, "${r.body.message}"`,r.status===404);
  const evil="Robert'); DROP TABLE pets;--";
  r=await call('POST','/api/contact',{name:evil,email:'evil@example.com',subject:'SQL test',message:'test'}); const ps=await call('GET','/api/pets'); const ad=await call('GET','/api/admin/data',null,A);
  rec('T29','SQL injection attempt in name field',"name = Robert'); DROP TABLE pets;--",'201; stored as plain text; pets table intact',`${r.status}; ${ps.body.length} pets still listed; stored name = "${ad.body.messages[0].name}"`,r.status===201&&ps.body.length===15&&ad.body.messages[0].name===evil);
  console.log(JSON.stringify(out,null,1));
})();
