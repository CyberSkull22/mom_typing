import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion } from 'framer-motion';
import {
  getProfile,
  getSessionsForProfile,
  getNotesForPatient,
  updateProfile,
  archiveProfile,
  addMedicalNote,
} from '../../data/db';
import { exportPatientToFile } from '../../core/io/exportImport';
import {
  getPercentileForAge,
  getPercentileLabel,
} from '../../core/metrics/normativeData';
import { useToast } from '../../ui/Toast';
import ConfirmDialog from '../../ui/ConfirmDialog';
import PatientForm from './PatientForm';
import ProtocolList from './ProtocolList';
import type {
  Profile,
  Session,
  MedicalNote,
  ClinicalTag,
} from '../../core/types';

const CLINICAL_TAGS: ClinicalTag[] = [
  'dyspraxie',
  'hemiplegie',
  'retard-moteur',
  'trouble-coordination',
  'autre',
];

export default function PatientFile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [patient, setPatient] = useState<Profile | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [notes, setNotes] = useState<MedicalNote[]>([]);
  const [editing, setEditing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [noteTags, setNoteTags] = useState<ClinicalTag[]>([]);

  const load = () => {
    if (!id) return;
    getProfile(id).then((p) => p && setPatient(p));
    getSessionsForProfile(id).then(setSessions);
    getNotesForPatient(id).then(setNotes);
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleExport = async () => {
    if (!patient) return;
    try {
      await exportPatientToFile(patient.id);
      toast.success('Dossier patient export√©');
    } catch (err) {
      toast.error(`Erreur export : ${(err as Error).message}`);
    }
  };

  const handleArchive = async () => {
    if (!patient) return;
    await archiveProfile(patient.id);
    toast.success(`${patient.name} archiv√©`);
    navigate('/therapist');
  };

  const handleAddNote = async () => {
    if (!patient || !newNote.trim()) return;
    await addMedicalNote({
      id: crypto.randomUUID(),
      profileId: patient.id,
      therapistId: patient.therapistId ?? 'local',
      tags: noteTags,
      note: newNote.trim(),
      createdAt: new Date(),
    });
    setNewNote('');
    setNoteTags([]);
    toast.success('Note ajout√©e');
    load();
  };

  const handlePatientSubmit = async (updated: Profile) => {
    await updateProfile(updated.id, updated);
    toast.success('Patient mis √† jour');
    setEditing(false);
    load();
  };

  if (!patient) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-gray-500">
        Chargement du dossier patient‚Ä¶
      </div>
    );
  }

  if (editing) {
    return (
      <div className="min-h-screen bg-gray-900 p-6 flex items-center justify-center">
        <PatientForm
          initial={patient}
          therapistId={patient.therapistId ?? 'local'}
          onSubmit={handlePatientSubmit}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  const avgWpm =
    sessions.length > 0
      ? Math.round(sessions.reduce((s, sess) => s + sess.metrics.wpm, 0) / sessions.length)
      : 0;
  const avgAcc =
    sessions.length > 0
      ? Math.round(
          sessions.reduce((s, sess) => s + sess.metrics.accuracy, 0) / sessions.length,
        )
      : 0;

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <button
              onClick={() => navigate('/therapist')}
              className="text-gray-400 hover:text-white transition text-sm mb-2"
            >
              ‚Üê Tous les patients
            </button>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <span className="text-4xl">{patient.avatar.character}</span>
              {patient.name}
              {patient.archived && (
                <span className="text-xs px-2 py-1 rounded-full bg-gray-700 text-gray-400">
                  Archiv√©
                </span>
              )}
            </h1>
            <div className="text-sm text-gray-400 mt-1">
              {patient.age} ans ¬∑ {patient.ageGroup} ¬∑{' '}
              {patient.laterality === 'gaucher'
                ? 'ü´≤ Gaucher'
                : patient.laterality === 'droitier'
                  ? 'ü´± Droitier'
                  : 'Lat√©ralit√© non √©tablie'}
            </div>
            {patient.clinicalTags && patient.clinicalTags.length > 0 && (
              <div className="flex gap-2 mt-2">
                {patient.clinicalTags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-2 py-0.5 rounded-full bg-red-600/20 text-red-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(true)}
              className="px-4 py-2 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition text-sm"
            >
              ‚úé Modifier
            </button>
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition text-sm"
            >
              ‚¨á Exporter
            </button>
            <button
              onClick={() => setArchiving(true)}
              className="px-4 py-2 bg-gray-700 text-gray-300 rounded-xl hover:bg-red-600 hover:text-white transition text-sm"
            >
              üóÑ Archiver
            </button>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Stats */}
          <div className="bg-gray-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Statistiques</h2>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-gray-700/50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-indigo-400">
                  {sessions.length}
                </div>
                <div className="text-xs text-gray-400 mt-1">Sessions</div>
              </div>
              <div className="bg-gray-700/50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-green-400">{avgAcc}%</div>
                <div className="text-xs text-gray-400 mt-1">Pr√©cision moy.</div>
              </div>
              <div className="bg-gray-700/50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-yellow-400">{avgWpm}</div>
                <div className="text-xs text-gray-400 mt-1">WPM moyen</div>
              </div>
            </div>

            {/* Normative percentile */}
            {sessions.length > 0 && (
              <div className="bg-gray-700/30 rounded-xl p-4 mb-4">
                {(() => {
                  const percentile = getPercentileForAge(patient.age, avgWpm);
                  const label = getPercentileLabel(percentile);
                  return (
                    <>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <div className="text-sm text-gray-300">
                            Percentile normatif ({patient.age} ans)
                          </div>
                          <div className="text-xs text-gray-500 mt-1">{label}</div>
                        </div>
                        <div className="text-2xl font-bold text-cyan-400">
                          P{percentile}
                        </div>
                      </div>
                      <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                      `<dÈv
$  0`§   $  ! `" (0ab  (( cÒrÛD!md•"i-dudl Rmu.de‰ftld TrafSkdign-aÏË"du3atio*-50p"    " § "    $  $!°p  0 rvyle=;{
  `0 ( 0¿  $   †  !(%"† `"  viDd`:!d${percenphley≠@,J!)    "@!  0   p(" !  )`! 0:faekg‚ouÊ|>
h b!® !  0 & 0  §       Ë89(( &nileqz,fr`idnd)?3‰≠oh`#ef44- #f5ym0v$¢ß3pge. 30&c4e4#'(H"& !  !     0!0  h0      Ü}Ω
 ""®    &    $"∞ 2    /?Jd Ä  ° $ #"  ∞      </diV>
   "  †  !( (†` †! †%<dIt 3Ïas3N	mw-"Flmxe*erpif},"auean ¸ixt-J#0qxM tu8t-g0a˘-60p Ìt-1">  !e0  $"    ` 0 †§0 2!0∏Á1c.øP0º/30a.?
` h0  "†0 2†&°b †£   , ,Úpao6¯354.Ûp Ó>
"$ d(    %(	`""† † †† `4w`)~T5:<Ør2aj> (   ! (" ! †  0 " ¢0 0 ˜pan>P?5|+qphn>
 †  "& !  '  "† `∞ $  4qan>P148º/s0a«*
0h ! `      $ *       </dlv>"(h$(  %0(   ¢ "$"`8/?J ` `` ` 0 !    (  );8 $    `       j|	)u`     0  (    </div>
 ``1 !  h 4"©|

      "" `z/* Mmt~w`qwalid} mev29}C */\
†    "&(°$  ]Û}ssio~slulgT* > 0&(,(4    " b$  !<$av$claSsNumE<bgrcd c:it-coÏs3$cap-">
     ¢  b b     <dkv#cla{3.amebg-'zAi/0¶u0 roundEf%ÿl†p#;"udh0/·enteÚ>* " 0 † Ä$$" $ 0$ †>div clafQN mÂ="tuxv-p.`fknt≠jnlD tÂ∏d'Orq~ce,4∞0>
0$¿  $ ( !†  ("0$††"kMati*0+wft
  (    `#0$"0†(ê " "  SessÈOnc*redUkehb    †$ 8b`0$     ‚8 " (c,$3•Ûs) <æ s!ª$3ess*}epˆicwoavubaggqbecwTwrItaol-
 )` $    8†!     $‡a $! 0,
`  d ∏ ,!  !h$   !  ")  Û!cÛIo~[/lengtj`
0!(     $ p" 0  2!!`9}:"¢ )h "( $a    0 !  6spaNs|arsjume}*4exV-xÚ fÔo|(Óorodmb~`msoÛpa..@ )*0`#" "°   $`  !~/div>    !     0""  0 ºdav claSQN`mÙ=be~d-[pXx] teHt)&ray)>01 mÙØu"∫
 !  $  !k"    $0 0@uz«Èe"d£!ppvi0Moy J   (`     ©   0 `$=+davÆ8" †"h 8$!z0§ )iòodiv>
†      " 0  `!!4tiv!cl¡rRŒce%;"beWr!}≠300/e8rult}d-j| p=5 tUXt?ceo|e2#~
  ` @$ b  •(01 †  <dyT c|arcOimÂ#6ext-x\4vont-bol$$tgxt/pink)40*?
    !    ∞ !   $  r
kMatxÓrOuNdxJ0 $    !00"  Å †     sessiO~s.re@}cm($ † `  ¢" !h0(   ‡`  ( ®S. cess)b=¶ s"+$raÛsmmeuphcSqrmQzD7ra|)knViviabiliw}l 0   *!(" `x$   (0!    0.":    & 1  0 8†$  †(†h+ / ≥esSikns>jdngrh,2∞¢0†  d    $   !  °?}j!   $    !    $ °   ¨s‡an ClassNaMe=4fxt-xs fkotmN/z-am: Os</s0qn?J0 2 ∞ (   (   " `ú/ta6~  °  $   # () "†d<dlv cmas≥Name=tÂhd%!pp∏\·tExt-Frai%¥00$mt-1"
†"†!    4h(   $   0 ^‡2)abilhd√Å ·qÒ˝i
 b  `    "     ¶  <odit> ` ! t` ††`($†( '‰svæ
( "b! 4 `  $  ¿ º%Ëw chmQrN5ma}"`w-Gra{-?00-=0$potndE$0h< p-3 Uexv-cunter>
†a (0†à ( $`! 0d $¥lmv cl!CqNÂme;Ñqux}?xl nÔÏtm"Øld dezV-pu‚lc=3p&:J@ "  $`D   Ä(     1;Map`ÆrÔu|D,
 ‡!  0  ( †2  !†   †"$sescy/Æ#bmmucV(*     ` 0@ (``(1 2 ,0 h )u< w`cc	†=> 3 )®kgsˇ.m!|`ics.~h·tioug7nq~ity ä §      %(    $ `      ,
  ! $"Ä!`   !  † 2 0! ©")!sewÛi}hsn|eng~h%
%`"  $    "≤" §  §)}
   (   +†"       $,-spag"c4!˜s^eÌe= lex¸-xs†fnnt-ormef.-ms<.rrkn>é(† †`   †   0  ∞¬º.dir∂
 4$`   #        eÈ Û|k„{F·i%9#tgxt-K1)x9 tyl	fr@p/6∞0(it-w2>* †   §$   ††    0 $0R”πF%nsrat¬© r9thm`
ê!(0b!  $$# ` $0p%,/$iV>
 "0(` ( 0 )!$4†>/tif>   0!0   ê`$4 ,/fÈr.J8 ""!¢" "   )Ï

  !!††   ``˚/™Fa|hbu5)stopPef$sis3ionc!cou~t ™OÌä(  !p  "0`!"{SessIon{>sOl·(IC) =>"sÆendwdT{Fat
g=e) &&(( $  #8  "4 `"†<dkv†sdasrNameΩ mtm4 bg=·}ber≠90/31 b^RÊer0bzremr=au‚gx=∑08?!4 R/eNte$=xl¢p3 4epT-QM`tE¯4,am‚ez-304*>J§ †"    ( "4  `„¢Á\ß [rewsions&gihumr(4s) 6 {.eode@P{atiguÂ).lgnßth]`sEsSmn,S)"`2r”®tÀ®o)s)
`  h$ (("00 ` $(popÚ(g tig5u
    †  (!   ` </dip6
 $  $    (p)}L !` `     >/fKf>
  ` !$  *%s.@QrtosOls`(.(‡ $0 0   <X≤o$ncohN©st(cdieÓ`Id?jxapiMn4iD} .ûJ*$`        {/" BQr{{j *o˝*!,     "0 <diw b|asc¬amg|bo-graq-000!jouo|md,2xl(p=6"æ"††   0``0 &,l;clacìj!mi†}ezu=ng"ffO4,suMacofd"text-w(ipm0|b-¥">
!† 0   !"  esshm"s$r˙®bem|Gs    ) !$0† ` .Ø(3>
 †§ $$(!  (˘7ess!oNs:lengtË ˝9%10 æ 
  `82" &  `21 , cLaSsJ`ÌLù¢text)wÚaym404†peyÙ≠sm≤ûEucune cdsqion en0ggicÊr√)e</p¥
 ""¥  "$(`0`( 8 (*1 "!    "§%% "}l-f slacs^ame8¢grqbe-y≠rbma|	)ù2 'ˆerf|kw-q%a5to#æ
  †$ *  †" $"{cessign2
(`$   "®     %  /snÎCe<=0`)"  ® 2  1  *d ,†  >rave"s≈,)    *`   0 0  `‡  .Ìa(®„e{synÓ) ΩÆ†("`a &  )   !!f  &   ºd*v
 "  `0†$    $ 0¥! Key=ss}s1ioÓ≠©dµ
  4`b `!  ``    " " " c,awsLamE}nldz Ituo{-„entmr%juqTi&0-bgTwee. ph-4 qi≠1 bg-krc{=7 ¥/38 kuNdedmxd%te{t-sM"
!t  " 0`  ( † #0 2  ~*)(‡   0 ! 0    !" (!à ~Qpan c,awsN·o¸9#¥u8v-c2ey,#0&>$1 Ä0‡ &   $ †  $b ! "{nEw#LaTo(secÛ(on.yapqgd@t.ToLocan%FAtmSts-`wbr-FR')}ä    " ` (  (©    d "(</Span?ä ®0  0      †h (0(  ! |sqqo Cl·1s\ae=ctext-gpqy,400">{sGc{ig~.ı}peU=os`an?:   †    	"2$!0pa   !¨(<spaÓ¢Îl`s3Lg-‰="ueXt≠'re`~-400Ê>
 0  ":°   !("0† $ †`a  {Õaxl.zowlÂ8seÛsIl*>Ìe|raos.ArgqvIcy)U%
( "  (`   !0!`†  (`&0,/s`An6é †" 0!<"0 al (0` @    <{pan†sl·Ss~amÂ}¢pex4-indigO!401* ‡!"  $ p Ä  4$(† @   {åatX,Ro3ld.cÂ3siejÆ-m|sÈCs&7pm)]0PM$" (b !    ¢" e † $  4n{p`n>ä `  0    )  10$  1<?dIvæ*(2  "  *®!  ( ") † #  Ñ (   <.di6~
  " $ §†( "	}
  2 ∞'   "<?dIV>

- (       {.* NotUq4/`
      (a  <lÈfha#s3Namg=0Íg,gra}Ω∏215zØu~dÂd-3Hl†p%t>ä† †!†"   0 !<(≥ a|acsMale1toxt-hg TonSmmijol‰ vdpt%wiiue lB-6">L.t·w ·yioqwes,nx3>` 4 2`•! "`ˇ'* New notu-goÚm0*.~
   ° h    Ä <div olassNaÏE="mf-5 bW-Ár`{)700/10 rkuneIdoxn a-0c:
  8††!#00 $$(,tddpu·O !   ""a$!4!†$ %va,ue=znUwZnpe}*†@  "    $ ¨b   onChilgm{ e! 9v†setNe?No|e(e.4er'et.vaLuu)]
   (` ¿,$4)  (rÌWs5{}
"(4   " 0  0 # $x|eCu(o-fe="Noafmlle†kjsev4etmoÓ Ámyf!awe‚ÄÆ"
$40`     ,1 0°h cla[sNaÌgπ"w"tll"px.π r˚-6"rownda$-ln02'mcÛHy-00 4exT%chi4m Texd-sm O5tlËn-)nNe FgCww:rm~Ái2†@}cus:ry6g,mjfiwo%µ00 mb=2"
  (b 0 &  )Ä$$?>
   $  "    "$ >$`f0alcrsNa-d="f,el itmew%sentmr2wa`)2 bdeÿ=˜rap¢6
    `` $4†† ,""!jCLIéGELWPAF.Ì p((t-$=>$" " "*     8 $  >ÊutpOn
8@0$ ( `† "0 $® 0   kdy={|u $†"`$  ``  ¢0$" ¢ pÔne9Cc={*) ø<*0†   $    0 0¢@ !   0!qetNOtETcgsh™tre~¨=> "  a (" " 0 Ä  0# ! prev>ËnÛmudEy(u),/"t:e˜.ÊamtEr(x	 ?(p"!=="t  :"[.&*p`gv,"v],0   † "§    h`` 30 )!j2#"   `(a   p  ††  }J0   0©  !@ ""$"0   $snk2sN!mg=Î`TeHuzs0qö-zhpq-p0vkun`gd-beÏÌ(dvqn;iTimn  ˚*† ``† %  † h b "a( !notecgÛ.ÈncÏ5f$s*t	
      ( 0  $ (` $(,†  $(? %bgbee,4 p/8∞ duxq-w(iDe'™  ( êÑ "0    (   !a(h 0 :$Îkg/wsayo'10$tgxt-evay/48  Hov%r8bG%cbiq-68 '
  "    !†a†   ((  `ı <"" h   p`    ` ! $æ™ &° °      8` 0 d"%≤[t\*0!$  ∞    $  † † ".Cudt'næ!         `È! ( +)}å°(!$0"     ! "( <jttoh"   0#$"¢8 ¥"† h:ojGlick-w¸aNDmeADeDote}
"  "*4   ∞@0† ""`0d9SA`ÍmEø_!new∆nte.drim()}   `$`$    0$) @!™cLAwsNe%Ω,ml-aÙÂ qx≠3$p{$4g,i~@i'*->00 vexp-ˇhiue text<xs rgwnDÂe-lglvOlt-se|ibmdd$xotır∫cg≠ildigi='30 tngi§)_b"$accfLed>oracÂty/42"!®" ††!$ (¢   ($
Ä#   (  $°8 ¨ (`∞Azo}ter$    h     $ †  8/bu`t/n<
0 0 ®  "0(†0†</dit
&10(  0     <?dLvæ
    1!†  p 0sÓnt5{Ænajg|`†?== 0 ;°(   4    Ä    "!>Q cmassO)}a=®~qP5!gpcq$5p"4pXtÌsl".AuCunL nmte"p.ux CÂ`P¡thult>q6†0 ∞†e    $m : ($†`@ "$" `   †div alcwqLaee˝Û0ce%y-(
    ! "4†  p` ( {ntmq*map((not%) 9, J   !  `((† "" +0ºdiv·+%y=ªnÔte.it} clascŒakd=kg%cRay%∑20/19 zouÓf≈D-xl p)4".
 ‚!   (  !      `   ,Div claÛsNam="rlgx iuEm3ceMte`†wep-2 mj,2"|
 n( !  ° )`     & 4 (~s0az {-!qwaem=*text)Js!td|t-gr@Û-5∞8b4(,  ‡ ®`  	$ "å 8!  ! 0{.er@auanoTe.sru!tmdt9>tÔLkC!-eT‡puQtbino(/fr-FR?)Ì
0!  ‡ @¶¢)  0 " î± d !ú'sQ·o>n 0 e 0      ! 0 `0   †Ynote.taÁs.map htag)¢=:((
 ` ¢(   ((†( 1h    #@0  <s·nä0      *&"(`  $!`  `  9ey={tqe=
` 0§!`2 § 0$ `$4†!(02 ($$cdÂsQOaÌe="uaxv-|{‚Qx-ˆts-9 rouNdepmwul~(bg-6%d/02/24"dext≠r%d-<0pbä"b$†!$6  `  0 `    †$"  :
`   "   $    !  ¢    ( ∞ !{eig}*       ` " §  †!!   0  (ºspunæ
0  * *   (0 †1" †0h d+i}  †0 $  ,(   ` † † øfig>0  h($   ° (   ‡ap  <`"#|a„^qmu="ddz6-ezc·=116†Fgxı-˚m ohx|mw|aÎe-tv%+l)je&> !  †"  !Ë  "0) ! Zl~ta.ooTe?
( ∞†     d®  ® ,   </p3
 `12( $" † ! $   0ºod)v>$ 0†(r"$!$ "2   %)q.       !   ( º.div:
 $! ! °`!$0$+} %   $† ("(4?dyv>(  †!`</≠ot,on.liF<
A `  $¸Otk6
  "  ",GoofmrÌTaaLog      í otef=;!zchivhnG|J° $ ¢3  title="≤„hÈver!CM PquyGt"?20&( †0 #oessaga=y`%{pcthe~<lÓa|e] serA1masqu√≠ te hc lItg iais†touTtk smS0d+on√)es¢;cdrsyonc,!ngÙes, potMaoles) smnd0bovsern√©ar.`]0  Ä!`  co`fp{mLabe~="”rc`)∂ezh   `  pdangıb
!0† $†" /nKgngAre=zË·nflmrczi2e˝  0#$ (oEancÂl5z()$=>"sUtAÚkh)vhnÊ(Fa|Ûm)œ" "  #>0 0</di~.N` );˝
