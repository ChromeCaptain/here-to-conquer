// Anbindung an Firebase: anonyme Anmeldung und Firestore
import cfg from './config.js';
import {initializeApp} from './lib/firebase-app.js';
import {getAuth,signInAnonymously,connectAuthEmulator} from './lib/firebase-auth.js';
import {getFirestore,connectFirestoreEmulator,doc,collection,getDoc,getDocs,setDoc,deleteDoc,onSnapshot} from './lib/firebase-firestore.js';
let ready=null;
const plain=v=>JSON.parse(JSON.stringify(v)); // Firestore nimmt kein undefined
const err=e=>({code:{'permission-denied':'invalid_argument','invalid-argument':'invalid_argument'}[e?.code]||e?.code||'unavailable',message:e?.message});
const wrap=p=>p.catch(e=>{throw err(e)});
const snap=s=>({id:s.id,exists:s.exists(),data:()=>s.data()});
export function open(){return ready??=connect().catch(e=>{ready=null;throw e})}
async function connect(){
  if(!cfg.apiKey||!cfg.projectId)throw{code:'config'};
  const app=globalThis.__app??=initializeApp(cfg),auth=getAuth(app),fs=getFirestore(app);
  if(cfg.emulator&&!globalThis.__emu){globalThis.__emu=true;connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(fs,'127.0.0.1',8080)}
  await auth.authStateReady();
  const user=auth.currentUser||(await signInAnonymously(auth)).user;
  const db={
    doc:p=>({get:()=>wrap(getDoc(doc(fs,p)).then(snap)),set:v=>wrap(setDoc(doc(fs,p),plain(v))),onSnapshot:(f,bad)=>onSnapshot(doc(fs,p),s=>f(snap(s)),e=>bad(err(e)))}),
    collection:c=>({onSnapshot:(f,bad)=>onSnapshot(collection(fs,c),q=>f({docs:q.docs.map(snap)}),e=>bad(err(e)))}),
    async purge(code){
      const b='games/'+code;
      for(const c of ['players','answers'])for(const d of (await getDocs(collection(fs,b+'/'+c))).docs)await deleteDoc(d.ref);
      await deleteDoc(doc(fs,b+'/sync/state'));await deleteDoc(doc(fs,b));
    }
  };
  return{uid:user.uid,db};
}
