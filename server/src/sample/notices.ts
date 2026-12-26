// Sample notices for our made-up college, so the site is never empty.
//
// Each code is fixed, so a chirp recorded today still works after the data is reset.
// To add a notice: copy a block, choose a new 6-character id (letters and digits,
// but no I, L, O or U) and write the text.

import type { NoticeTexts } from '../../../shared/src/types.ts'

export interface SampleNotice {
  /** 6 characters. The two check characters are added for you. */
  id: string
  /** The login names of two different people in the same office. */
  writer: string
  approver: string
  /** Oldest first. The last one is what students see. */
  versions: NoticeTexts[]
  /** Leave this out for a normal notice. */
  state?: 'waiting' | 'withdrawn'
  withdrawReason?: string
}

export const SAMPLE_NOTICES: SampleNotice[] = [
  {
    id: 'H8TK4W',
    writer: 'hostel-clerk',
    approver: 'hostel-head',
    versions: [
      {
        en: {
          title: 'No hot water in Block C on 5 January',
          body: 'The solar heater in Block C will be repaired on Tuesday, 5 January 2027, from 6 AM to 2 PM. There will be no hot water during this time. Block B bathrooms on the ground floor will be open for Block C students.',
        },
      },
    ],
  },
  {
    id: 'F2NE9D',
    writer: 'exam-clerk',
    approver: 'exam-head',
    state: 'withdrawn',
    withdrawReason: 'The date was wrong. The last date is still 8 January.',
    versions: [
      {
        en: {
          title: 'Last date for exam fees is now 20 January',
          body: 'The last date to pay the semester exam fee has moved to Wednesday, 20 January 2027. No late fee will be charged before this date.',
        },
      },
    ],
  },
  {
    id: 'K7QX2M',
    writer: 'exam-clerk',
    approver: 'exam-head',
    versions: [
      {
        en: {
          title: 'Mid-semester exams start on 11 January',
          body: 'The mid-semester exams for all second-year students will start on Monday, 11 January 2027. Room lists will be on the Exam Branch board by 8 January. Every exam runs from 10 AM to 12 noon.',
        },
        hi: {
          title: 'मध्य-सत्र परीक्षाएँ 11 जनवरी से शुरू होंगी',
          body: 'द्वितीय वर्ष के सभी छात्रों की मध्य-सत्र परीक्षाएँ सोमवार, 11 जनवरी 2027 से शुरू होंगी। कमरों की सूची 8 जनवरी तक परीक्षा शाखा के बोर्ड पर लगा दी जाएगी। हर परीक्षा सुबह 10 बजे से दोपहर 12 बजे तक होगी।',
        },
        te: {
          title: 'మిడ్ సెమిస్టర్ పరీక్షలు జనవరి 11 నుంచి',
          body: 'రెండవ సంవత్సరం విద్యార్థులందరికీ మిడ్ సెమిస్టర్ పరీక్షలు సోమవారం, జనవరి 11, 2027 నుంచి ప్రారంభమవుతాయి. గదుల జాబితా జనవరి 8 నాటికి పరీక్షల విభాగం బోర్డుపై ఉంటుంది. ప్రతి పరీక్ష ఉదయం 10 గంటల నుంచి మధ్యాహ్నం 12 గంటల వరకు ఉంటుంది.',
        },
      },
      {
        en: {
          title: 'Mid-semester exams start on 18 January',
          body: 'The mid-semester exams for all second-year students will start on Monday, 18 January 2027. Room lists will be on the Exam Branch board by 15 January. Every exam runs from 10 AM to 12 noon.',
        },
        hi: {
          title: 'मध्य-सत्र परीक्षाएँ 18 जनवरी से शुरू होंगी',
          body: 'द्वितीय वर्ष के सभी छात्रों की मध्य-सत्र परीक्षाएँ सोमवार, 18 जनवरी 2027 से शुरू होंगी। कमरों की सूची 15 जनवरी तक परीक्षा शाखा के बोर्ड पर लगा दी जाएगी। हर परीक्षा सुबह 10 बजे से दोपहर 12 बजे तक होगी।',
        },
        te: {
          title: 'మిడ్ సెమిస్టర్ పరీక్షలు జనవరి 18 నుంచి',
          body: 'రెండవ సంవత్సరం విద్యార్థులందరికీ మిడ్ సెమిస్టర్ పరీక్షలు సోమవారం, జనవరి 18, 2027 నుంచి ప్రారంభమవుతాయి. గదుల జాబితా జనవరి 15 నాటికి పరీక్షల విభాగం బోర్డుపై ఉంటుంది. ప్రతి పరీక్ష ఉదయం 10 గంటల నుంచి మధ్యాహ్నం 12 గంటల వరకు ఉంటుంది.',
        },
      },
    ],
  },
  {
    id: 'R4TB9C',
    writer: 'bus-clerk',
    approver: 'bus-head',
    versions: [
      {
        en: {
          title: 'No 5:30 PM bus on Route 4 on Monday',
          body: 'The 5:30 PM bus on Route 4 (campus to railway station) will not run on Monday, 4 January 2027, because it is being repaired. The 6:45 PM bus will run as usual.',
        },
        hi: {
          title: 'सोमवार को रूट 4 की शाम 5:30 की बस नहीं चलेगी',
          body: 'रूट 4 (कैंपस से रेलवे स्टेशन) की शाम 5:30 बजे की बस सोमवार, 4 जनवरी 2027 को नहीं चलेगी, क्योंकि उसकी मरम्मत हो रही है। शाम 6:45 बजे की बस रोज़ की तरह चलेगी।',
        },
        te: {
          title: 'సోమవారం రూట్ 4 సాయంత్రం 5:30 బస్సు లేదు',
          body: 'రూట్ 4 (క్యాంపస్ నుంచి రైల్వే స్టేషన్) సాయంత్రం 5:30 బస్సు మరమ్మతుల కారణంగా సోమవారం, జనవరి 4, 2027న నడవదు. సాయంత్రం 6:45 బస్సు యథావిధిగా నడుస్తుంది.',
        },
      },
    ],
  },
  {
    id: 'E5HT6V',
    writer: 'exam-clerk',
    approver: 'exam-head',
    state: 'waiting',
    versions: [
      {
        en: {
          title: 'Hall tickets are ready from 13 January',
          body: 'Second-year students can collect their mid-semester hall tickets from the Exam Branch counter from Wednesday, 13 January 2027, between 10 AM and 4 PM. Please bring your college ID card.',
        },
      },
    ],
  },
]
