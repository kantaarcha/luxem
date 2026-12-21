import type { GrammarPoint } from '../../types';

export const GRAMMAR_POINTS: GrammarPoint[] = [
  // K1
  {
    id: 'g-k1-pronouns-sinn',
    chapterId: 'kapitel-1',
    titleTh: 'คำสรรพนามและกริยาสำคัญ: sinn (เป็น/อยู่/คือ)',
    titleLu: 'Personalpronomen & sinn',
    explanationTh:
      'เวลาอ่านหนังสือจะเจอรูปประโยคแนะนำตัวที่ใช้กริยา sinn และสรรพนามเหล่านี้ตลอด จำชุดนี้ได้จะอ่าน Kapitel 1 ง่ายขึ้นมากครับ',
    bullets: [
      'ech sinn = ฉันเป็น',
      'du bass = เธอ/คุณ (ไม่เป็นทางการ) เป็น',
      'hien / si / hatt / et ass = เขา / เธอ / มัน เป็น',
      'mir sinn = พวกเราเป็น',
      'dir sidd = พวกคุณ / คุณ (สุภาพ ใช้ตัวใหญ่ Dir) เป็น',
      'si sinn = พวกเขาเป็น',
    ],
    examples: [
      { lu: 'Ech sinn Anna.', th: 'ฉันคือแอนนา' },
      { lu: 'Wouhier kommt Dir?', th: 'คุณมาจากที่ไหนครับ/คะ? (สุภาพ)', note: 'สังเกต Dir ขึ้นต้นตัวใหญ่' },
    ],
  },
  {
    id: 'g-k1-present-tense',
    chapterId: 'kapitel-1',
    titleTh: 'การผันกริยาปัจจุบัน (Präsens) แบบเร็วๆ',
    titleLu: 'kommen · wunnen · schwätzen',
    explanationTh:
      'กริยาปกติลงท้ายด้วย -en ให้ตัด -en ออกแล้วเติมท้ายตามประธาน (กริยาในลักเซมเบิร์กมีกฎ n-rule ด้วย แต่ช่วง A1 ให้จำรูปแบบที่เห็นบ่อยก่อน)',
    bullets: [
      'ech kommen / ech schwätzen',
      'du kënns / du schwätz',
      'hien/si kënnt / schwätzt',
      'mir kommen / mir schwätzen',
      'dir kommt / dir schwätzt',
      'si kommen / si schwätzen',
    ],
    examples: [
      { lu: 'Ech wunnen zu Esch.', th: 'ฉันอาศัยอยู่ที่เมืองเอช' },
      { lu: 'Si schwätzt Franséisch.', th: 'เธอพูดภาษาฝรั่งเศส' },
    ],
  },

  // K2
  {
    id: 'g-k2-hunn',
    chapterId: 'kapitel-2',
    titleTh: 'กริยา hunn (มี) — ใช้ถามอายุและครอบครัว',
    titleLu: 'hunn (to have)',
    explanationTh:
      'ในภาษาลักเซมเบิร์กใช้ hunn บอกจำนวนสมาชิกในครอบครัว หรือสิ่งที่มี คล้ายภาษาเยอรมัน/อังกฤษ (hunn = have)',
    bullets: [
      'ech hunn (ฉันมี)',
      'du hues (เธอมี)',
      'hien / si / et huet (เขา/เธอ/มันมี)',
      'mir hunn (พวกเรามี)',
      'dir hutt (คุณ/พวกคุณมี)',
      'si hunn (พวกเขามี)',
    ],
    examples: [
      { lu: 'Ech hunn ee Brudder.', th: 'ฉันมีพี่ชาย/น้องชายหนึ่งคน' },
      { lu: 'Hutt Dir Kanner?', th: 'คุณมีลูกไหมครับ/คะ?' },
    ],
  },
  {
    id: 'g-k2-eifeler-regel',
    chapterId: 'kapitel-2',
    titleTh: 'กฎ Eifeler Regel (n-Regel) — ทำไมตัว -n เดี๋ยวมีเดี๋ยวหาย?',
    titleLu: 'n-Regel',
    explanationTh:
      'จุดที่คนอ่านเองงงที่สุดคือบางทีคำเดิมมีตัว -n ท้ายคำ แต่บางทีไม่มี เหตุผลคือตัว -n จะถูก “คงไว้” เมื่อคำถัดไปขึ้นต้นด้วยสระ (a, e, i, o, u, ä, ë, é) หรือพยัญชนะ d, h, n, t, z',
    bullets: [
      'จำตัวย่อช่วยจำ: “d-h-n-t-z + สระ” → เก็บ -n ไว้',
      'นอกเหนือจากนั้น → ตัด -n ออกเพื่อให้ออกเสียงลื่นขึ้น',
    ],
    examples: [
      { lu: 'e Kaffi (ตัด n)', th: 'กาแฟหนึ่งแก้ว (K ไม่อยู่ใน d,h,n,t,z)' },
      { lu: 'en Auto (เก็บ n)', th: 'รถยนต์หนึ่งคัน (A เป็นสระ)' },
      { lu: 'een Dag (เก็บ n)', th: 'หนึ่งวัน (D อยู่ใน d,h,n,t,z)' },
    ],
  },

  // K3
  {
    id: 'g-k3-articles',
    chapterId: 'kapitel-3',
    titleTh: 'คำนำหน้านาม (Articles) และเพศ 3 เพศ',
    titleLu: 'den/de · d’ · d’',
    explanationTh:
      'คำนามลักเซมเบิร์กมี 3 เพศ คือ ชาย (m) หญิง (f) และกลาง (n) เวลาเรียนคำศัพท์ควรจำคำนำหน้าคู่ไปด้วยเสมอ',
    bullets: [
      'เพศชาย (m): den / de (ไม่ชี้เฉพาะ: een / e) เช่น de Kaffi',
      'เพศหญิง (f): d’ (ไม่ชี้เฉพาะ: eng) เช่น d’Zopp',
      'เพศกลาง (n): d’ (ไม่ชี้เฉพาะ: een / e) เช่น d’Waasser',
      'พหูพจน์ (pl): d’ (เหมือนหญิง/กลาง)',
    ],
    examples: [
      { lu: 'Ech bestellen e Kaffi an eng Zopp.', th: 'ฉันสั่งกาแฟหนึ่งแก้วและซุปหนึ่งถ้วย' },
    ],
  },

  // K4
  {
    id: 'g-k4-separable-verbs',
    chapterId: 'kapitel-4',
    titleTh: 'กริยาแยกส่วน (Trennbare Verben)',
    titleLu: 'opstoen → stinn ... op',
    explanationTh:
      'ในบทกิจวัตรจะเจอคำอย่าง opstoen (ตื่นนอน) หรือ ufroen พอเอามาแต่งประโยค ส่วนหน้า (op-) จะถูกดีดไปไว้ท้ายประโยคเสมอ',
    bullets: [
      'รูปตั้งต้น: opstoen (op + stoen)',
      'ในประโยค: ประธาน + stinn (ผัน) + เวลา/ส่วนขยาย + op',
      'คำกริยาหลักต้องอยู่ตำแหน่งที่ 2 ของประโยคเสมอ (V2 rule)',
    ],
    examples: [
      { lu: 'Ech stinn all Dag um 7 Auer op.', th: 'ฉันตื่นนอนทุกวันตอน 7 โมง' },
    ],
  },
  {
    id: 'g-k4-days',
    chapterId: 'kapitel-4',
    titleTh: 'วันทั้ง 7 ในสัปดาห์',
    titleLu: 'D’Deeg vun der Woch',
    explanationTh: 'จำเรียงตามสัปดาห์เพื่อเอาไว้อ่านตารางเวลาและนัดหมายใน Kapitel 4',
    bullets: [
      'Méindeg (จันทร์) · Dënschdeg (อังคาร) · Mëttwoch (พุธ)',
      'Donneschdeg (พฤหัส) · Freideg (ศุกร์)',
      'Samschdeg (เสาร์) · Sonndeg (อาทิตย์)',
      'am = ใน/วัน (เช่น e Méindeg = วันจันทร์นี้)',
    ],
    examples: [{ lu: 'E Freideg hunn ech fräi.', th: 'วันศุกร์นี้ฉันว่าง/หยุดงาน' }],
  },

  // WK1
  {
    id: 'g-wk1-checklist',
    chapterId: 'widderhuelung-1',
    titleTh: 'เช็กลิสต์ก่อนผ่านไป Kapitel 5',
    explanationTh: 'ลองพูดประโยคสั้นๆ เหล่านี้ด้วยตัวเองโดยไม่ดูโน้ต ถ้าพูดได้ถือว่าพร้อมลุยต่อครับ',
    bullets: [
      'แนะนำตัว: ชื่อ มาจากไหน พูดภาษาอะไรได้บ้าง',
      'บอกที่อยู่ เบอร์โทร และจำนวนคนในครอบครัว',
      'สั่งเครื่องดื่ม/อาหารและถามราคาได้',
      'บอกเวลาตื่นนอนและวันในสัปดาห์ได้',
    ],
    examples: [
      { lu: 'Moien, ech heeschen ... Ech kommen aus Thailand.', th: 'สวัสดี ฉันชื่อ... มาจากประเทศไทย' },
    ],
  },

  // K5
  {
    id: 'g-k5-gar',
    chapterId: 'kapitel-5',
    titleTh: 'การบอกความชอบด้วยคำว่า gär (และ net gär)',
    titleLu: 'gär / net gär',
    explanationTh:
      'แทนที่จะต้องจำกริยา “ชอบ” หลายคำ ในลักเซมเบิร์กแค่ใส่ gär หลังคำกริยา (หรือหลังประธานในประโยคคำถาม) ก็แปลว่า “ชอบทำ...” แล้วครับ',
    bullets: [
      'ชอบ: Verb + gär',
      'ไม่ชอบ: Verb + net gär',
      'ชอบมาก: Verb + ganz gär',
    ],
    examples: [
      { lu: 'Ech kachen gär.', th: 'ฉันชอบทำอาหาร' },
      { lu: 'Ech lafen net gär.', th: 'ฉันไม่ชอบวิ่ง' },
    ],
  },

  // K6
  {
    id: 'g-k6-directions',
    chapterId: 'kapitel-6',
    titleTh: 'ประโยคถามทางและบอกตำแหน่งที่ใช้บ่อย',
    titleLu: 'Wou ass ...?',
    explanationTh: 'ใช้คำสั่งสุภาพกับคนแปลกหน้า (Gitt = เชิญไป / คืนรูป Dir) เพื่อให้ถาม-ตอบเรื่องทางในเมืองได้คล่อง',
    bullets: [
      'Wou ass ...? = ...อยู่ที่ไหน?',
      'Gitt riichtaus = ตรงไป',
      'Gitt lénks / riets = เลี้ยวซ้าย / ขวา',
      'nieft / virun / hannert = ข้างๆ / ข้างหน้า / ข้างหลัง',
    ],
    examples: [
      { lu: 'Entschëllegt, wou ass d’Arrêt vum Bus?', th: 'ขอโทษครับ ป้ายรถบัสอยู่ตรงไหน?' },
    ],
  },

  // WK2
  {
    id: 'g-wk2-summary',
    chapterId: 'widderhuelung-2',
    titleTh: 'ภาพรวมความพร้อมระดับ A1',
    explanationTh: 'ครบทั้ง 6 บทและ 2 บททบทวนแล้ว ลองทำ Flashcard ทวนคำศัพท์ที่เคยกด “ยังจำไม่ได้” และเช็กเฉลยบน sdl.inll.lu ครับ',
    bullets: [
      'มั่นใจกับการฟังบทสนทนาที่ความเร็ว 1.0x',
      'จำกริยาหลัก 4 ตัวได้ขึ้นใจ: sinn, hunn, goen, kommen',
      'เข้าใจคำสั่งในหนังสือ A1 เกือบทั้งหมดโดยไม่ต้องเปิดดิก',
    ],
    examples: [
      { lu: 'Vill Erfolleg weiderhin mam Lëtzebuergesch!', th: 'ขอให้โชคดีกับการเรียนภาษาลักเซมเบิร์กต่อไป!' },
    ],
  },
];

export const ORTHOGRAFIE_2020 = [
  {
    title: 'สระพิเศษ 3 ตัวที่เจอบ่อยในหนังสือ',
    body: 'ภาษาลักเซมเบิร์กใช้เครื่องหมายบนสระเพื่อให้รู้วิธีออกเสียงชัดเจน:',
    items: [
      { token: 'ë', desc: 'ออกเสียงสั้น “เออ/เอิ” เช่น Lëtzebuerg (เลิต-เซอ-เบือร์ค), schëlleg' },
      { token: 'é', desc: 'ออกเสียง “เอ” (ชัดและตึงกว่า e ธรรมดา) เช่น Kéis (เคส), Café, Léisung' },
      { token: 'ä', desc: 'ออกเสียง “แอ” เช่น Schwätzt (ชแวัตส์ท), Äddi (แอด-ดี), Zäit (ไซท์)' },
    ],
  },
  {
    title: 'กฎ Eifeler Regel (การเก็บหรือตัดตัว -n ท้ายคำ)',
    body: 'อัปเดตหลักการเขียนปี 2020 ทำให้กฎชัดเจนขึ้น: เก็บตัว -n ท้ายคำไว้ เมื่อคำถัดไปขึ้นต้นด้วยสระ หรือพยัญชนะ d, h, n, t, z เท่านั้น',
    items: [
      { token: 'en Apel', desc: 'เก็บ n เพราะ Apel ขึ้นต้นด้วยสระ A' },
      { token: 'e Buch', desc: 'ตัด n เพราะ B ไม่อยู่ใน d, h, n, t, z' },
      { token: 'den Train', desc: 'เก็บ n เพราะ T อยู่ใน d, h, n, t, z' },
      { token: 'de Bus', desc: 'ตัด n เพราะ B ไม่อยู่ใน d, h, n, t, z' },
    ],
  },
  {
    title: 'เครื่องหมายอะพอสทรอฟี (d’)',
    body: 'คำนำหน้านามหญิง/กลาง/พหูพจน์ ใช้ d’ แปะหน้าคำนามได้ทั้งตอนพูดและเขียน (แนะนำให้จำคู่ไปกับคำนามตั้งแต่ A1)',
    items: [
      { token: 'd’Stad', desc: 'เมือง / ตัวเมือง (ในลักเซมเบิร์กมักหมายถึง Luxembourg City)' },
      { token: 'd’Sprooch', desc: 'ภาษา' },
      { token: 'd’Kanner', desc: 'เด็กๆ (พหูพจน์)' },
    ],
  },
  {
    title: 'ตัวพิมพ์ใหญ่สำหรับคำนาม (เหมือนภาษาเยอรมัน)',
    body: 'คำนามทุกคำในภาษาลักเซมเบิร์กขึ้นต้นด้วยตัวพิมพ์ใหญ่เสมอ รวมถึงสรรพนามสุภาพ Dir (คุณ) และ Ären (ของคุณ)',
    items: [
      { token: 'den Numm', desc: 'นามสกุล/ชื่อ — คำนามขึ้นต้นด้วยตัวใหญ่ N' },
      { token: 'Dir / Äre', desc: 'คุณ / ของคุณ (แบบสุภาพ) — ขึ้นต้นตัวใหญ่แม้กลางประโยค' },
    ],
  },
];
