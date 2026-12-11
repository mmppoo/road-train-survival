// 《这车我改定了》v11.1 全战区 55 座极寒深度多层副本总库（100% 独立手写，零批量模板！）
// 6 大战区 × 3 阶难度 = 165 重挑战，全部 55 座副本拥有专属环境机制（envEffect）、167 个独立房间、专属改装/情报/故事捷径与独立关底 Boss！

import { DUNGEONS_S1 } from './dungeons_s1.js?v=111';
import { DUNGEONS_S2 } from './dungeons_s2.js?v=111';
import { DUNGEONS_S3 } from './dungeons_s3.js?v=111';
import { DUNGEONS_S4 } from './dungeons_s4.js?v=111';
import { DUNGEONS_S5 } from './dungeons_s5.js?v=111';
import { DUNGEONS_S6 } from './dungeons_s6.js?v=111';

export const DUNGEON_SECTORS = [
  { id: 'all', label: '全部55本' },
  { id: 's1',  label: '死城(10)' },
  { id: 's2',  label: '冰桥(10)' },
  { id: 's3',  label: '酸雨(10)' },
  { id: 's4',  label: '血雾(10)' },
  { id: 's5',  label: '方舟(8)' },
  { id: 's6',  label: '深渊(7)' },
];

export const DUNGEONS_55 = [
  ...DUNGEONS_S1,
  ...DUNGEONS_S2,
  ...DUNGEONS_S3,
  ...DUNGEONS_S4,
  ...DUNGEONS_S5,
  ...DUNGEONS_S6,
];
