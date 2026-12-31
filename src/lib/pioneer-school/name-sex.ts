// Irmão ou irmã pelo primeiro nome (sem serviço externo). Na dúvida devolve null: a ficha pede para conferir.
import { foldName } from "./model";

const words = (s: string) => new Set(s.trim().split(/\s+/));
/** Terminam em "a" (ou som parecido) e são masculinos; ou outras terminações masculinas. */
const MALE = words(`abel abraao adao adail adelson ademar ademir adilson adriel afonso agnaldo ailton alan alberto alcides alex alexandre alexsandre alfredo aldair aldemir alisson allan altair alvaro amadeu amaury amilcar anderson andre noah angelo anibal anselmo antoine antonio aristides armando arnaldo arthur artur augusto baltazar bartolomeu benjamim benjamin bento bernardino bernardo boaventura bonifacio breno bruno caio caleb carlos cassiano celestino celso cesar charles christian cicero cipriano claudemir claudio clayton cleber cleiton clodoaldo cristian cristiano daniel dany dario davi david delfim denilson denis dennis diogo dominic domingos douglas edgar edilson edmar edmilson edmundo edson eduardo edvaldo efraim elcio elder eli elia elias eliel eliezer eliseu elton emanuel emerson emidio enoque enzo erasmo eric erick ernesto esdras estevao euclides euder evandro everton ezequias ezequiel fabio fabricio felipe felix fernando fidel filipe flavio francisco frederico gabriel gaspar gedeao geovane geraldo gerson gil gilberto gilmar gilson giovanni gustavo haroldo heitor helder helio henrique herbert hermes hugo humberto igor inacio isaac isaias isaque ismael israel ivan ivo jacob jacinto jaime jair jairo jason jean jefferson jeremias jesse joao joaquim job joel jonas jonatas jonathan jordan jorge jose josemar josias josue juliao julio juscelino juvenal kelvin kevin kleber laercio laurindo lazaro leandro leonardo leonel lino lourenco lucas luciano lucio luis luiz luka luca macario manuel manoel marcelo marcio marco marcos mario marlon martinho mateus matheus matias mauricio mauro max maxwell micael michael miguel milton misael moises moacir murilo natanael nathan nelson neemias nestor newton nicolas nicolau nilson nilton noe oliver orlando oscar osmar osvaldo oswaldo otavio pascoal patrick paulo pedro rafael raimundo ramon raul reginaldo reinaldo renato ricardo richard rivaldo robert roberto robson rodrigo roger rogerio romulo ronaldo rubens rui ruy salomao samuel sandro saul sebastiao sergio severino silas silvano silverio silvio simao simeao stefan teofilo thiago thomas tiago timoteo tobias tomas tome ubirajara ulisses valdemar valdemir valdir valter vander vanderlei vasco vicente victor vinicius vitor vladimir wagner waldir walter wanderley wanderson washington welington wellington wendel wesley william willian wilson xavier zacarias zeferino zito`);
const FEMALE = words(`abigail agnes alana aline alice amelie anabel anais andressa ane angel angeles anne annie arlete audrey beatriz belen bernadete berenice betel bete beth betty carmen carol caroline cassilda catherine celeste celine charlotte chloe christiane cirene claire clarice cleide cleonice conceicao consolacao cris cristiane cristine daiane daniele danielle dagmar deise dayse debora deborah denise diane dinah doris dulce edite edith elen eliane elisabete elisabeth elizabeth elisangele ellen eloah emily emmanuelle ester esther eunice evelin evelyn fatimah flor franciele gisele giselle gladys gleice grace graziele guiomar heloise ines ingrid irene iris isabel isabelle isis ivone ivonete jacqueline jacquiline janaine jane janete jaqueline jenifer jennifer jessie joice josiane josefine joyce judite judith julie juliane jussele karen karine kate katherine keila kelly laiane lais larisse leonor lilian lourdes luce luciane luciene lucimar luz luzinete madalene maite margarete marie mariane marilene marilyn marjorie marlene marli mercedes michele michelle miriam mirian monique nadine nair naomi natalie neide nicole nicolle noemi odete olive pilar priscile rachel raquel rebeque rosane rose rosely rosemary rosangele roseane rosicleide rosimeire ruth rute sabine salete sara sarah shirley sheila silvane simone solange socorro sofie sol sonie soraia stefanie stephanie sueli suely suellen susan suzane suzete tais thais tatiane teodore vaneide vanderleia viviane vivien wanderleia yasmin zenaide zuleide`);
const EITHER = words("ariel alexis darci dominique eden francis gerly helo jaci jacy josy juraci kim lee nadir osmarina rosario sam sasha sidnei trindade valdeci yuri adir");

export type Sex = "m" | "f";
export function sexFromName(fullName: string): Sex | null {
  const first = foldName(fullName).replace(/^(irmao|irma|ir\.)\s+/, "").split(/[\s-]+/)[0] ?? "";
  if (first.length < 2 || EITHER.has(first)) return null;
  if (MALE.has(first)) return "m";
  if (FEMALE.has(first)) return "f";
  if (/(son|aldo|ando|ardo|erto|ilto|ildo|undo|ino|iano|ario|elio|icio|ulio|enio)$/.test(first)) return "m";
  if (/o$/.test(first)) return "m";
  if (/a$/.test(first)) return "f";
  if (/(ete|ette|ene|ane|iele|ielle|ice|eide|ine)$/.test(first)) return "f";
  return null;
}
/** Ancião e servo são sempre homens; depois vale o JW Hub; por último, o nome. */
export function decideSex(p: { privilege: string | null; hubSex: Sex | null; fullName: string }): { sex: Sex | null; sex_source: string | null } {
  if (p.privilege === "elder" || p.privilege === "ms") return { sex: "m", sex_source: "privilege" };
  if (p.hubSex) return { sex: p.hubSex, sex_source: "jwhub" };
  const sex = sexFromName(p.fullName);
  return { sex, sex_source: sex ? "name" : null };
}
