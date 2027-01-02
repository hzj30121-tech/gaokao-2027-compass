/**
 * 自动生成文件 — 严禁手改数值（防幻觉铁律）
 * 数据源：
 * - 湖南省教育考试院《湖南省2026年普通高校招生本科批(普通类)第一次投档分数线》（2026-07-19）
 * - 湖南省教育考试院《湖南省2025年普通高校招生本科批(普通类)第一次投档分数线》（2025-07-20）
 * 生成脚本：npx tsx scripts/extract-hunan-official.ts
 * 收录高校数：148 所（双年普通批实录 146 所，单年/专项 2 所）
 */

export interface HunanOfficialGroupSnapshot {
  code: string;
  name: string;
  score: number;
  tieBreaker?: string;
  remark?: string;
}

export interface HunanOfficialSchoolRecord {
  universityKey: string;
  groups2026: HunanOfficialGroupSnapshot[];
  groups2025: HunanOfficialGroupSnapshot[];
  coop2026?: Array<{ code: string; name: string; score: number; remark?: string }>;
  coop2025?: Array<{ code: string; name: string; score: number; remark?: string }>;
}

export const HUNAN_OFFICIAL_25_26: Record<string, HunanOfficialSchoolRecord> = {
  "上海中医药大学": {
    "universityKey": "上海中医药大学",
    "groups2026": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 613,
        "tieBreaker": "语数223/外语122"
      }
    ],
    "groups2025": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 597,
        "tieBreaker": "语数222/外语134"
      }
    ]
  },
  "上海交通大学": {
    "universityKey": "上海交通大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 695,
        "tieBreaker": "语数261/外语145"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 679,
        "tieBreaker": "语数245/外语138"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 685,
        "tieBreaker": "语数256/外语145"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 671,
        "tieBreaker": "语数255/外语144"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 669
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 668
      }
    ]
  },
  "上海体育大学": {
    "universityKey": "上海体育大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 584,
        "tieBreaker": "语数222/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 574,
        "tieBreaker": "语数227/外语122"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 563,
        "tieBreaker": "语数220/外语117"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 556,
        "remark": "外语成绩不低于100分"
      }
    ]
  },
  "上海外国语大学": {
    "universityKey": "上海外国语大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 617,
        "tieBreaker": "语数237/外语138"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 610,
        "tieBreaker": "语数229/外语131"
      }
    ]
  },
  "上海大学": {
    "universityKey": "上海大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 622,
        "tieBreaker": "语数230/外语135"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 619,
        "tieBreaker": "语数239/外语121"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 616,
        "tieBreaker": "语数231/外语137"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 613,
        "tieBreaker": "语数226/外语131"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 583
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 582
      }
    ],
    "coop2025": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 583
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 574
      }
    ]
  },
  "上海海洋大学": {
    "universityKey": "上海海洋大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 598,
        "tieBreaker": "语数210/外语120"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 587,
        "tieBreaker": "语数221/外语122"
      }
    ],
    "coop2026": [
      {
        "code": "202组",
        "name": "第202组(中外合作办学或国际项目)",
        "score": 557
      }
    ],
    "coop2025": [
      {
        "code": "202组",
        "name": "第202组(中外合作办学或国际项目)",
        "score": 546
      }
    ]
  },
  "上海财经大学": {
    "universityKey": "上海财经大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 631,
        "tieBreaker": "语数242/外语131"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 627,
        "tieBreaker": "语数225/外语137"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 628,
        "tieBreaker": "语数247/外语128"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 622,
        "tieBreaker": "语数230/外语134"
      }
    ]
  },
  "东北农业大学": {
    "universityKey": "东北农业大学",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 563,
        "tieBreaker": "语数196/外语118"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 542,
        "tieBreaker": "语数193/外语123"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 539,
        "tieBreaker": "语数195/外语115"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 534,
        "tieBreaker": "语数191/外语121"
      }
    ],
    "groups2025": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 556,
        "tieBreaker": "语数212/外语99"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 551,
        "tieBreaker": "语数210/外语97"
      }
    ],
    "coop2025": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 521
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 514
      }
    ]
  },
  "东北大学": {
    "universityKey": "东北大学",
    "groups2026": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 625,
        "tieBreaker": "语数230/外语129"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 619,
        "tieBreaker": "语数230/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 622,
        "tieBreaker": "语数224/外语136"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 613,
        "tieBreaker": "语数231/外语124"
      }
    ],
    "coop2026": [
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 596
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 594
      }
    ],
    "coop2025": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 586
      }
    ]
  },
  "东北大学(秦皇岛分校)": {
    "universityKey": "东北大学(秦皇岛分校)",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 620,
        "tieBreaker": "语数233/外语117"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 604,
        "tieBreaker": "语数237/外语137"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 612,
        "tieBreaker": "语数222/外语133"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 601,
        "tieBreaker": "语数229/外语121"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 591
      },
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 586
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 594
      }
    ]
  },
  "东北师范大学": {
    "universityKey": "东北师范大学",
    "groups2026": [
      {
        "code": "113组",
        "name": "第113组",
        "score": 601,
        "tieBreaker": "语数232/外语111"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 579,
        "tieBreaker": "语数216/外语107"
      }
    ],
    "groups2025": [
      {
        "code": "116组",
        "name": "第116组",
        "score": 606,
        "tieBreaker": "语数243/外语122"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 601,
        "tieBreaker": "语数211/外语136"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 575,
        "tieBreaker": "语数215/外语115"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 569,
        "tieBreaker": "语数213/外语121"
      }
    ],
    "coop2026": [
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 591
      }
    ],
    "coop2025": [
      {
        "code": "218组",
        "name": "第218组(中外合作办学或国际项目)",
        "score": 584
      },
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 556,
        "remark": "要求英语语种"
      }
    ]
  },
  "东北林业大学": {
    "universityKey": "东北林业大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 581,
        "tieBreaker": "语数192/外语130"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 569,
        "tieBreaker": "语数219/外语112"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 564,
        "tieBreaker": "语数218/外语133"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 562,
        "tieBreaker": "语数218/外语114"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 558,
        "tieBreaker": "语数210/外语130"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 550,
        "tieBreaker": "语数217/外语106"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 543,
        "tieBreaker": "语数212/外语108"
      }
    ],
    "coop2026": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 550
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 545
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 532
      }
    ],
    "coop2025": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 518
      }
    ]
  },
  "东华大学": {
    "universityKey": "东华大学",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 616,
        "tieBreaker": "语数224/外语132"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 610,
        "tieBreaker": "语数227/外语116"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 609,
        "tieBreaker": "语数235/外语121"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 602,
        "tieBreaker": "语数216/外语136"
      }
    ]
  },
  "东南大学": {
    "universityKey": "东南大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 657,
        "tieBreaker": "语数248/外语144"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 652,
        "tieBreaker": "语数247/外语142"
      }
    ]
  },
  "中南大学": {
    "universityKey": "中南大学",
    "groups2026": [
      {
        "code": "113组",
        "name": "第113组",
        "score": 653,
        "tieBreaker": "语数240/外语131"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 646,
        "tieBreaker": "语数240/外语139"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 637,
        "tieBreaker": "语数233/外语139"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 635,
        "tieBreaker": "语数230/外语137"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 633,
        "tieBreaker": "语数222/外语137"
      }
    ],
    "groups2025": [
      {
        "code": "119组",
        "name": "第119组",
        "score": 655,
        "tieBreaker": "语数252/外语138"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 629,
        "tieBreaker": "语数236/外语133"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 625,
        "tieBreaker": "语数242/外语136"
      }
    ],
    "coop2026": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 612
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 606
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 606
      }
    ],
    "coop2025": [
      {
        "code": "217组",
        "name": "第217组(中外合作办学或国际项目)",
        "score": 585
      }
    ]
  },
  "中南财经政法大学": {
    "universityKey": "中南财经政法大学",
    "groups2026": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 614,
        "tieBreaker": "语数235/外语124"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 609,
        "tieBreaker": "语数222/外语142"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 609,
        "tieBreaker": "语数231/外语129"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 601,
        "tieBreaker": "语数223/外语128"
      }
    ],
    "coop2026": [
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 593
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 582
      }
    ],
    "coop2025": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 580
      }
    ]
  },
  "中国人民公安大学": {
    "universityKey": "中国人民公安大学",
    "groups2026": [],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 611,
        "tieBreaker": "语数238/外语121"
      }
    ]
  },
  "中国人民大学": {
    "universityKey": "中国人民大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 673,
        "tieBreaker": "语数243/外语149"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 673,
        "tieBreaker": "语数247/外语144"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 669,
        "tieBreaker": "语数261/外语137"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 667,
        "tieBreaker": "语数246/外语139"
      }
    ]
  },
  "中国传媒大学": {
    "universityKey": "中国传媒大学",
    "groups2026": [
      {
        "code": "112组",
        "name": "第112组",
        "score": 622,
        "tieBreaker": "语数236/外语129"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 618,
        "tieBreaker": "语数221/外语134"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 617,
        "tieBreaker": "语数234/外语136"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 612,
        "tieBreaker": "语数222/外语128"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 605,
        "tieBreaker": "语数228/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "112组",
        "name": "第112组",
        "score": 615,
        "tieBreaker": "语数241/外语121"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 613,
        "tieBreaker": "语数223/外语128"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 605,
        "tieBreaker": "语数228/外语127"
      }
    ],
    "coop2026": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 588
      },
      {
        "code": "215组",
        "name": "第215组(中外合作办学或国际项目)",
        "score": 577
      }
    ],
    "coop2025": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 576
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 573
      }
    ]
  },
  "中国农业大学": {
    "universityKey": "中国农业大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 628,
        "tieBreaker": "语数220/外语131"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 622,
        "tieBreaker": "语数227/外语119"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 599,
        "tieBreaker": "语数237/外语104"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 617,
        "tieBreaker": "语数242/外语134"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 604,
        "tieBreaker": "语数236/外语127"
      }
    ],
    "coop2026": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 612
      }
    ]
  },
  "中国地质大学(北京)": {
    "universityKey": "中国地质大学(北京)",
    "groups2026": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 604,
        "tieBreaker": "语数226/外语122"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 603,
        "tieBreaker": "语数227/外语137"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 602,
        "tieBreaker": "语数229/外语124"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 595,
        "tieBreaker": "语数220/外语118"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 595,
        "tieBreaker": "语数224/外语122"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 597,
        "tieBreaker": "语数209/外语123"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 595,
        "tieBreaker": "语数219/外语115"
      }
    ],
    "coop2026": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 562
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 561
      }
    ]
  },
  "中国地质大学(武汉)": {
    "universityKey": "中国地质大学(武汉)",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 608,
        "tieBreaker": "语数220/外语127"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 605,
        "tieBreaker": "语数229/外语122"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 598,
        "tieBreaker": "语数240/外语93"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 604,
        "tieBreaker": "语数223/外语134"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 599,
        "tieBreaker": "语数206/外语131"
      }
    ],
    "coop2026": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 595
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 593
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 590
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 579
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 576
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 568
      }
    ],
    "coop2025": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 595
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 594
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 587
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 578
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 555
      }
    ]
  },
  "中国政法大学": {
    "universityKey": "中国政法大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 642,
        "tieBreaker": "语数240/外语138"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 621,
        "tieBreaker": "语数219/外语139"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 620,
        "tieBreaker": "语数227/外语139"
      }
    ],
    "coop2026": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 571
      }
    ]
  },
  "中国海洋大学": {
    "universityKey": "中国海洋大学",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 631,
        "tieBreaker": "语数239/外语126"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 629,
        "tieBreaker": "语数232/外语140"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 623,
        "tieBreaker": "语数224/外语137"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 620,
        "tieBreaker": "语数244/外语134"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 614,
        "tieBreaker": "语数212/外语127"
      }
    ],
    "groups2025": [
      {
        "code": "113组",
        "name": "第113组",
        "score": 622,
        "tieBreaker": "语数232/外语132"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 622,
        "tieBreaker": "语数224/外语132"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 614,
        "tieBreaker": "语数210/外语128"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 610,
        "tieBreaker": "语数226/外语131"
      }
    ],
    "coop2026": [
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 609
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 605
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 587
      }
    ],
    "coop2025": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 605
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 600
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 598
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 594
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 592
      }
    ]
  },
  "中国石油大学(北京)": {
    "universityKey": "中国石油大学(北京)",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 608,
        "tieBreaker": "语数232/外语119"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 604,
        "tieBreaker": "语数229/外语126"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 606,
        "tieBreaker": "语数228/外语125"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 602,
        "tieBreaker": "语数214/外语135"
      }
    ],
    "coop2026": [
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 580
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 570
      }
    ]
  },
  "中国石油大学(华东)": {
    "universityKey": "中国石油大学(华东)",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 606,
        "tieBreaker": "语数230/外语144"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 601,
        "tieBreaker": "语数231/外语118"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 598,
        "tieBreaker": "语数233/外语117"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 596,
        "tieBreaker": "语数217/外语137"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 596,
        "tieBreaker": "语数221/外语125"
      }
    ]
  },
  "中国矿业大学": {
    "universityKey": "中国矿业大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 603,
        "tieBreaker": "语数211/外语121"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 593,
        "tieBreaker": "语数220/外语140"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 612,
        "tieBreaker": "语数234/外语134"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 591,
        "tieBreaker": "语数218/外语123"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 590,
        "tieBreaker": "语数227/外语126"
      }
    ],
    "coop2026": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 569
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 553
      }
    ],
    "coop2025": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 564
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 486
      }
    ]
  },
  "中国矿业大学(北京)": {
    "universityKey": "中国矿业大学(北京)",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 596,
        "tieBreaker": "语数227/外语125"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 591,
        "tieBreaker": "语数222/外语122"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 587,
        "tieBreaker": "语数238/外语116"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 581,
        "tieBreaker": "语数231/外语126"
      }
    ]
  },
  "中国科学技术大学": {
    "universityKey": "中国科学技术大学",
    "groups2026": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 674,
        "tieBreaker": "语数252/外语135"
      }
    ],
    "groups2025": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 668,
        "tieBreaker": "语数251/外语132"
      }
    ]
  },
  "中国科学院大学": {
    "universityKey": "中国科学院大学",
    "groups2026": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 677,
        "tieBreaker": "语数257/外语140"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 677,
        "tieBreaker": "语数258/外语146"
      }
    ]
  },
  "中国美术学院": {
    "universityKey": "中国美术学院",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 602,
        "tieBreaker": "语数218/外语123"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 592,
        "tieBreaker": "语数213/外语127"
      }
    ]
  },
  "中国药科大学": {
    "universityKey": "中国药科大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 636,
        "tieBreaker": "语数226/外语135"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 611,
        "tieBreaker": "语数225/外语131"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 604,
        "tieBreaker": "语数207/外语124"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 623,
        "tieBreaker": "语数223/外语124"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 607,
        "tieBreaker": "语数233/外语131"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 599,
        "tieBreaker": "语数216/外语129"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 595
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 586
      }
    ]
  },
  "中央民族大学": {
    "universityKey": "中央民族大学",
    "groups2026": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 620,
        "tieBreaker": "语数245/外语118"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 612,
        "tieBreaker": "语数233/外语130"
      }
    ],
    "groups2025": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 609,
        "tieBreaker": "语数230/外语132"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 606,
        "tieBreaker": "语数216/外语135"
      }
    ],
    "coop2026": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 597
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 593
      }
    ],
    "coop2025": [
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 586
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 575
      }
    ]
  },
  "中央美术学院": {
    "universityKey": "中央美术学院",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 605,
        "tieBreaker": "语数253/外语112"
      }
    ],
    "groups2025": [
      {
        "code": "205组",
        "name": "第205组",
        "score": 599,
        "tieBreaker": "语数237/外语126"
      }
    ]
  },
  "中央财经大学": {
    "universityKey": "中央财经大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 645,
        "tieBreaker": "语数239/外语135"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 623,
        "tieBreaker": "语数231/外语123"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 618,
        "tieBreaker": "语数234/外语125"
      }
    ],
    "coop2026": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 607
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 598
      }
    ]
  },
  "中山大学": {
    "universityKey": "中山大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 665,
        "tieBreaker": "语数253/外语139"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 648,
        "tieBreaker": "语数239/外语139"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 645,
        "tieBreaker": "语数229/外语136"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 642,
        "tieBreaker": "语数236/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 643,
        "tieBreaker": "语数250/外语135"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 641,
        "tieBreaker": "语数236/外语135"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 641,
        "tieBreaker": "语数232/外语129"
      }
    ]
  },
  "云南大学": {
    "universityKey": "云南大学",
    "groups2026": [
      {
        "code": "112组",
        "name": "第112组",
        "score": 601,
        "tieBreaker": "语数230/外语128"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 595,
        "tieBreaker": "语数212/外语120"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 589,
        "tieBreaker": "语数224/外语129"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 582,
        "tieBreaker": "语数224/外语125"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 580,
        "tieBreaker": "语数216/外语115"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 578,
        "tieBreaker": "语数214/外语122"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 573,
        "tieBreaker": "语数211/外语127"
      }
    ],
    "groups2025": [
      {
        "code": "113组",
        "name": "第113组",
        "score": 604,
        "tieBreaker": "语数223/外语122"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 588,
        "tieBreaker": "语数220/外语123"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 586,
        "tieBreaker": "语数224/外语129"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 582,
        "tieBreaker": "语数223/外语122"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 578,
        "tieBreaker": "语数225/外语126"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 567,
        "tieBreaker": "语数223/外语121"
      }
    ],
    "coop2026": [
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 580
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 557
      }
    ],
    "coop2025": [
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 576
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 529
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 500
      }
    ]
  },
  "兰州大学": {
    "universityKey": "兰州大学",
    "groups2026": [
      {
        "code": "114组",
        "name": "第114组",
        "score": 634,
        "tieBreaker": "语数237/外语119"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 630,
        "tieBreaker": "语数233/外语129"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 626,
        "tieBreaker": "语数234/外语124"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 625,
        "tieBreaker": "语数221/外语139"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 623,
        "tieBreaker": "语数229/外语136"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 622,
        "tieBreaker": "语数231/外语131"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 617,
        "tieBreaker": "语数234/外语125"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 616,
        "tieBreaker": "语数246/外语124"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 613,
        "tieBreaker": "语数218/外语128"
      },
      {
        "code": "123组",
        "name": "第123组",
        "score": 607,
        "tieBreaker": "语数229/外语129"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 603,
        "tieBreaker": "语数229/外语112"
      }
    ],
    "groups2025": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 607,
        "tieBreaker": "语数244/外语104"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 603,
        "tieBreaker": "语数224/外语134"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 603,
        "tieBreaker": "语数229/外语118"
      }
    ],
    "coop2026": [
      {
        "code": "224组",
        "name": "第224组(中外合作办学或国际项目)",
        "score": 590
      }
    ]
  },
  "内蒙古大学": {
    "universityKey": "内蒙古大学",
    "groups2026": [
      {
        "code": "113组",
        "name": "第113组",
        "score": 591,
        "tieBreaker": "语数232/外语133"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 564,
        "tieBreaker": "语数203/外语119"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 562,
        "tieBreaker": "语数214/外语118"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 556,
        "tieBreaker": "语数219/外语102"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 554,
        "tieBreaker": "语数200/外语114"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 553,
        "tieBreaker": "语数191/外语118"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 552,
        "tieBreaker": "语数201/外语126"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 552,
        "tieBreaker": "语数216/外语101"
      }
    ],
    "groups2025": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 583,
        "tieBreaker": "语数229/外语99"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 567,
        "tieBreaker": "语数214/外语124"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 557,
        "tieBreaker": "语数220/外语116"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 539,
        "tieBreaker": "语数225/外语118"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 534,
        "tieBreaker": "语数197/外语128"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 533,
        "tieBreaker": "语数205/外语98"
      }
    ]
  },
  "北京中医药大学": {
    "universityKey": "北京中医药大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 637,
        "tieBreaker": "语数245/外语129"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 607,
        "tieBreaker": "语数207/外语131"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 604,
        "tieBreaker": "语数220/外语129"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 592,
        "tieBreaker": "语数222/外语124"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 576,
        "tieBreaker": "语数216/外语125"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 587,
        "tieBreaker": "语数221/外语132"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 578,
        "tieBreaker": "语数227/外语108"
      }
    ]
  },
  "北京交通大学": {
    "universityKey": "北京交通大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 643,
        "tieBreaker": "语数248/外语129"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 643,
        "tieBreaker": "语数236/外语139"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 641,
        "tieBreaker": "语数254/外语126"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 628,
        "tieBreaker": "语数228/外语130"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 637,
        "tieBreaker": "语数242/外语129"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 636,
        "tieBreaker": "语数242/外语129"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 623,
        "tieBreaker": "语数225/外语134"
      }
    ],
    "coop2026": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 606
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 604
      }
    ],
    "coop2025": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 605
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 601
      }
    ]
  },
  "北京体育大学": {
    "universityKey": "北京体育大学",
    "groups2026": [
      {
        "code": "115组",
        "name": "第115组",
        "score": 603,
        "tieBreaker": "语数212/外语133"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 588,
        "tieBreaker": "语数210/外语138"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 582,
        "tieBreaker": "语数205/外语133"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 579,
        "tieBreaker": "语数217/外语138"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 572,
        "tieBreaker": "语数221/外语105"
      }
    ],
    "groups2025": [
      {
        "code": "114组",
        "name": "第114组",
        "score": 595,
        "tieBreaker": "语数235/外语131"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 593,
        "tieBreaker": "语数222/外语137"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 591,
        "tieBreaker": "语数235/外语135"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 582,
        "tieBreaker": "语数237/外语116"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 578,
        "tieBreaker": "语数223/外语121"
      }
    ],
    "coop2026": [
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 512
      }
    ],
    "coop2025": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 494,
        "remark": "外语成绩不低于105分"
      }
    ]
  },
  "北京化工大学": {
    "universityKey": "北京化工大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 621,
        "tieBreaker": "语数221/外语120"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 618,
        "tieBreaker": "语数240/外语127"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 616,
        "tieBreaker": "语数234/外语134"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 613,
        "tieBreaker": "语数224/外语127"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 615,
        "tieBreaker": "语数229/外语134"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 611,
        "tieBreaker": "语数232/外语115"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 607,
        "tieBreaker": "语数218/外语134"
      }
    ],
    "coop2026": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 588
      }
    ],
    "coop2025": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 574
      }
    ]
  },
  "北京外国语大学": {
    "universityKey": "北京外国语大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 630,
        "tieBreaker": "语数235/外语138"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 619,
        "tieBreaker": "语数236/外语115"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 617,
        "tieBreaker": "语数223/外语134"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 623,
        "tieBreaker": "语数231/外语130"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 619,
        "tieBreaker": "语数239/外语128"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 618,
        "tieBreaker": "语数250/外语137"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 616,
        "tieBreaker": "语数224/外语136"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 613,
        "tieBreaker": "语数242/外语129"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 574
      }
    ],
    "coop2025": [
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 596
      }
    ]
  },
  "北京大学": {
    "universityKey": "北京大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 690,
        "tieBreaker": "语数261/外语142"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 685,
        "tieBreaker": "语数256/外语139"
      }
    ]
  },
  "北京工业大学": {
    "universityKey": "北京工业大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 619,
        "tieBreaker": "语数226/外语130"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 610,
        "tieBreaker": "语数235/外语121"
      }
    ],
    "coop2026": [
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 603
      }
    ],
    "coop2025": [
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 598,
        "remark": "外语成绩不低于110分"
      }
    ]
  },
  "北京师范大学": {
    "universityKey": "北京师范大学",
    "groups2026": [
      {
        "code": "111组",
        "name": "第111组",
        "score": 639,
        "tieBreaker": "语数240/外语139"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 636,
        "tieBreaker": "语数232/外语137"
      }
    ],
    "groups2025": [
      {
        "code": "111组",
        "name": "第111组",
        "score": 638,
        "tieBreaker": "语数239/外语128"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 633,
        "tieBreaker": "语数252/外语135"
      }
    ]
  },
  "北京林业大学": {
    "universityKey": "北京林业大学",
    "groups2026": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 611,
        "tieBreaker": "语数220/外语122"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 602,
        "tieBreaker": "语数216/外语127"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 602,
        "tieBreaker": "语数233/外语118"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 595,
        "tieBreaker": "语数216/外语133"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 593,
        "tieBreaker": "语数203/外语137"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 588,
        "tieBreaker": "语数207/外语134"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 588,
        "tieBreaker": "语数209/外语107"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 587,
        "tieBreaker": "语数219/外语124"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 583,
        "tieBreaker": "语数208/外语130"
      }
    ],
    "groups2025": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 606,
        "tieBreaker": "语数236/外语119"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 601,
        "tieBreaker": "语数228/外语127"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 596,
        "tieBreaker": "语数222/外语121"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 593,
        "tieBreaker": "语数222/外语118"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 591,
        "tieBreaker": "语数218/外语117"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 589,
        "tieBreaker": "语数212/外语125"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 588,
        "tieBreaker": "语数223/外语128"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 588,
        "tieBreaker": "语数216/外语116"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 584,
        "tieBreaker": "语数218/外语128"
      }
    ],
    "coop2026": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 567,
        "remark": "外语成绩不低于100分"
      }
    ]
  },
  "北京理工大学": {
    "universityKey": "北京理工大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 672,
        "tieBreaker": "语数251/外语142"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 663,
        "tieBreaker": "语数246/外语139"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组(珠海校区)",
        "score": 666,
        "tieBreaker": "语数253/外语136"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 659,
        "tieBreaker": "语数240/外语143"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 635
      },
      {
        "code": "202组",
        "name": "第202组(中外合作办学或国际项目)",
        "score": 625
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 629
      },
      {
        "code": "202组",
        "name": "第202组(中外合作办学或国际项目)",
        "score": 621
      }
    ]
  },
  "北京科技大学": {
    "universityKey": "北京科技大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 634,
        "tieBreaker": "语数233/外语128"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 634,
        "tieBreaker": "语数243/外语134"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 631,
        "tieBreaker": "语数227/外语135"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 626,
        "tieBreaker": "语数238/外语121"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 625,
        "tieBreaker": "语数231/外语130"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 624,
        "tieBreaker": "语数237/外语124"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 620,
        "tieBreaker": "语数231/外语135"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 620,
        "tieBreaker": "语数237/外语126"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 616,
        "tieBreaker": "语数232/外语138"
      }
    ]
  },
  "北京航空航天大学": {
    "universityKey": "北京航空航天大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 666,
        "tieBreaker": "语数257/外语135"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 661,
        "tieBreaker": "语数246/外语135"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 639
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 637
      }
    ],
    "coop2025": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 640
      }
    ]
  },
  "北京邮电大学": {
    "universityKey": "北京邮电大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 658,
        "tieBreaker": "语数242/外语140"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 645,
        "tieBreaker": "语数238/外语144"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 649,
        "tieBreaker": "语数245/外语119"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 638,
        "tieBreaker": "语数252/外语124"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 622
      },
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 606
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 615
      },
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 600
      }
    ]
  },
  "华东师范大学": {
    "universityKey": "华东师范大学",
    "groups2026": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 644,
        "tieBreaker": "语数240/外语137"
      }
    ],
    "groups2025": [
      {
        "code": "113组",
        "name": "第113组",
        "score": 637,
        "tieBreaker": "语数239/外语138"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 636,
        "tieBreaker": "语数246/外语132"
      }
    ]
  },
  "华东理工大学": {
    "universityKey": "华东理工大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 617,
        "tieBreaker": "语数239/外语114"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 612,
        "tieBreaker": "语数239/外语124"
      }
    ]
  },
  "华中农业大学": {
    "universityKey": "华中农业大学",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 608,
        "tieBreaker": "语数221/外语133"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 603,
        "tieBreaker": "语数224/外语120"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 599,
        "tieBreaker": "语数219/外语117"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 586,
        "tieBreaker": "语数211/外语126"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 580,
        "tieBreaker": "语数203/外语123"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 577,
        "tieBreaker": "语数203/外语138"
      }
    ],
    "groups2025": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 595,
        "tieBreaker": "语数229/外语123"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 588,
        "tieBreaker": "语数198/外语115"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 581,
        "tieBreaker": "语数226/外语118"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 579,
        "tieBreaker": "语数224/外语129"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 559
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 552
      }
    ],
    "coop2025": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 558
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 547
      }
    ]
  },
  "华中师范大学": {
    "universityKey": "华中师范大学",
    "groups2026": [
      {
        "code": "128组",
        "name": "第128组",
        "score": 615,
        "tieBreaker": "语数220/外语135"
      },
      {
        "code": "130组",
        "name": "第130组",
        "score": 610,
        "tieBreaker": "语数228/外语130"
      },
      {
        "code": "129组",
        "name": "第129组",
        "score": 609,
        "tieBreaker": "语数212/外语138"
      },
      {
        "code": "127组",
        "name": "第127组",
        "score": 596,
        "tieBreaker": "语数220/外语134"
      }
    ],
    "groups2025": [
      {
        "code": "125组",
        "name": "第125组",
        "score": 611,
        "tieBreaker": "语数229/外语122"
      },
      {
        "code": "126组",
        "name": "第126组",
        "score": 606,
        "tieBreaker": "语数228/外语132"
      },
      {
        "code": "127组",
        "name": "第127组",
        "score": 597,
        "tieBreaker": "语数230/外语132"
      },
      {
        "code": "124组",
        "name": "第124组",
        "score": 593,
        "tieBreaker": "语数223/外语136"
      }
    ]
  },
  "华中科技大学": {
    "universityKey": "华中科技大学",
    "groups2026": [
      {
        "code": "118组",
        "name": "第118组",
        "score": 656,
        "tieBreaker": "语数243/外语140"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 645,
        "tieBreaker": "语数250/外语134"
      }
    ],
    "groups2025": [
      {
        "code": "116组",
        "name": "第116组",
        "score": 647,
        "tieBreaker": "语数228/外语137"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 646,
        "tieBreaker": "语数236/外语127"
      }
    ],
    "coop2026": [
      {
        "code": "220组",
        "name": "第220组(中外合作办学或国际项目)",
        "score": 617
      },
      {
        "code": "221组",
        "name": "第221组(中外合作办学或国际项目)",
        "score": 613
      }
    ],
    "coop2025": [
      {
        "code": "217组",
        "name": "第217组(中外合作办学或国际项目)",
        "score": 612
      },
      {
        "code": "218组",
        "name": "第218组(中外合作办学或国际项目)",
        "score": 609
      }
    ]
  },
  "华北电力大学(保定)": {
    "universityKey": "华北电力大学(保定)",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 640,
        "tieBreaker": "语数239/外语130"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 626,
        "tieBreaker": "语数228/外语137"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 618,
        "tieBreaker": "语数244/外语115"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 615,
        "tieBreaker": "语数223/外语137"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 601,
        "tieBreaker": "语数223/外语130"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 605,
        "tieBreaker": "语数239/外语124"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 590,
        "tieBreaker": "语数229/外语125"
      }
    ]
  },
  "华北电力大学(北京)": {
    "universityKey": "华北电力大学(北京)",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 649,
        "tieBreaker": "语数246/外语130"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 628,
        "tieBreaker": "语数242/外语138"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 614,
        "tieBreaker": "语数225/外语132"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 606,
        "tieBreaker": "语数235/外语130"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 617,
        "tieBreaker": "语数232/外语129"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 599,
        "tieBreaker": "语数235/外语124"
      }
    ]
  },
  "华南农业大学": {
    "universityKey": "华南农业大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 575,
        "tieBreaker": "语数217/外语117"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 563,
        "tieBreaker": "语数231/外语104"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 562,
        "tieBreaker": "语数214/外语105"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 570,
        "tieBreaker": "语数228/外语108"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 563,
        "tieBreaker": "语数218/外语124"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 563,
        "tieBreaker": "语数211/外语131"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 519,
        "remark": "外语成绩不低于90分"
      }
    ],
    "coop2025": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 447,
        "remark": "外语成绩不低于90分"
      }
    ]
  },
  "华南师范大学": {
    "universityKey": "华南师范大学",
    "groups2026": [
      {
        "code": "111组",
        "name": "第111组",
        "score": 614,
        "tieBreaker": "语数237/外语117"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 609,
        "tieBreaker": "语数223/外语135"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 608,
        "tieBreaker": "语数216/外语132"
      }
    ],
    "groups2025": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 602,
        "tieBreaker": "语数215/外语131"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 601,
        "tieBreaker": "语数234/外语135"
      }
    ]
  },
  "华南理工大学": {
    "universityKey": "华南理工大学",
    "groups2026": [
      {
        "code": "112组",
        "name": "第112组",
        "score": 660,
        "tieBreaker": "语数248/外语141"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 647,
        "tieBreaker": "语数249/外语128"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 644,
        "tieBreaker": "语数251/外语124"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 644,
        "tieBreaker": "语数249/外语131"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 643,
        "tieBreaker": "语数243/外语129"
      }
    ],
    "groups2025": [
      {
        "code": "115组",
        "name": "第115组",
        "score": 647,
        "tieBreaker": "语数251/外语128"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 638,
        "tieBreaker": "语数237/外语140"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 636,
        "tieBreaker": "语数243/外语134"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 633,
        "tieBreaker": "语数237/外语129"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 632,
        "tieBreaker": "语数235/外语130"
      }
    ],
    "coop2026": [
      {
        "code": "216组",
        "name": "第216组(中外合作办学或国际项目)",
        "score": 606
      }
    ]
  },
  "南京中医药大学": {
    "universityKey": "南京中医药大学",
    "groups2026": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 598,
        "tieBreaker": "语数226/外语124"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 555,
        "tieBreaker": "语数217/外语117"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 546,
        "tieBreaker": "语数207/外语121"
      }
    ],
    "groups2025": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 597,
        "tieBreaker": "语数215/外语137"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 576,
        "tieBreaker": "语数241/外语99"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 568,
        "tieBreaker": "语数214/外语129"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 541,
        "tieBreaker": "语数208/外语112"
      }
    ]
  },
  "南京信息工程大学": {
    "universityKey": "南京信息工程大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 604,
        "tieBreaker": "语数217/外语126"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 600,
        "tieBreaker": "语数231/外语115"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 598,
        "tieBreaker": "语数225/外语122"
      }
    ]
  },
  "南京农业大学": {
    "universityKey": "南京农业大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 588,
        "tieBreaker": "语数209/外语129"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 582,
        "tieBreaker": "语数220/外语99"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 581,
        "tieBreaker": "语数229/外语127"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 579,
        "tieBreaker": "语数220/外语125"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 553
      }
    ]
  },
  "南京医科大学": {
    "universityKey": "南京医科大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 627,
        "tieBreaker": "语数236/外语117"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 615,
        "tieBreaker": "语数225/外语123"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 603,
        "tieBreaker": "语数215/外语133"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 600,
        "tieBreaker": "语数211/外语124"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 600,
        "tieBreaker": "语数229/外语135"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 600,
        "tieBreaker": "语数226/外语137"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 597,
        "tieBreaker": "语数202/外语135"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 593,
        "tieBreaker": "语数214/外语112"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 585,
        "tieBreaker": "语数223/外语111"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 581,
        "tieBreaker": "语数203/外语134"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 579,
        "tieBreaker": "语数215/外语131"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 557,
        "tieBreaker": "语数202/外语131",
        "remark": "只招收英语语种考生"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 556,
        "tieBreaker": "语数197/外语127"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 525,
        "tieBreaker": "语数209/外语101"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 606,
        "tieBreaker": "语数217/外语125"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 569,
        "tieBreaker": "语数207/外语132"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 563,
        "tieBreaker": "语数226/外语118"
      }
    ]
  },
  "南京大学": {
    "universityKey": "南京大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 674,
        "tieBreaker": "语数254/外语140"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 666,
        "tieBreaker": "语数260/外语138"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 642
      }
    ]
  },
  "南京师范大学": {
    "universityKey": "南京师范大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 596,
        "tieBreaker": "语数229/外语129"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 596,
        "tieBreaker": "语数222/外语119"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 601,
        "tieBreaker": "语数223/外语128"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 597,
        "tieBreaker": "语数225/外语121"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 588,
        "tieBreaker": "语数234/外语118"
      }
    ]
  },
  "南京林业大学": {
    "universityKey": "南京林业大学",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 593,
        "tieBreaker": "语数228/外语118"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 576,
        "tieBreaker": "语数219/外语110"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 570,
        "tieBreaker": "语数209/外语120"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 570,
        "tieBreaker": "语数211/外语113"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 564,
        "tieBreaker": "语数210/外语123"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 555,
        "tieBreaker": "语数203/外语131"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 577,
        "tieBreaker": "语数220/外语109"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 575,
        "tieBreaker": "语数223/外语119"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 569,
        "tieBreaker": "语数220/外语109"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 559,
        "tieBreaker": "语数206/外语122"
      }
    ]
  },
  "南京理工大学": {
    "universityKey": "南京理工大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 641,
        "tieBreaker": "语数246/外语135"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 629,
        "tieBreaker": "语数236/外语122"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 627,
        "tieBreaker": "语数225/外语127"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 620,
        "tieBreaker": "语数228/外语135"
      }
    ]
  },
  "南京航空航天大学": {
    "universityKey": "南京航空航天大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 647,
        "tieBreaker": "语数249/外语132"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 643,
        "tieBreaker": "语数238/外语141"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 630,
        "tieBreaker": "语数244/外语129"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 625,
        "tieBreaker": "语数242/外语129"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 612
      },
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 608
      }
    ],
    "coop2025": [
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 602
      }
    ]
  },
  "南京邮电大学": {
    "universityKey": "南京邮电大学",
    "groups2026": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 619,
        "tieBreaker": "语数229/外语122"
      }
    ],
    "groups2025": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 609,
        "tieBreaker": "语数246/外语122"
      }
    ]
  },
  "南华大学": {
    "universityKey": "南华大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 560,
        "tieBreaker": "语数199/外语130"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 541,
        "tieBreaker": "语数189/外语124"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 524,
        "tieBreaker": "语数207/外语128"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 523,
        "tieBreaker": "语数217/外语81"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 516,
        "tieBreaker": "语数208/外语112"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 569,
        "tieBreaker": "语数229/外语115"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 523,
        "tieBreaker": "语数205/外语105"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 519,
        "tieBreaker": "语数221/外语102"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 513,
        "tieBreaker": "语数193/外语125"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 513,
        "tieBreaker": "语数219/外语102"
      }
    ]
  },
  "南开大学": {
    "universityKey": "南开大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 647,
        "tieBreaker": "语数243/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 642,
        "tieBreaker": "语数243/外语137"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 640,
        "tieBreaker": "语数253/外语134"
      }
    ]
  },
  "南昌大学": {
    "universityKey": "南昌大学",
    "groups2026": [
      {
        "code": "126组",
        "name": "第126组",
        "score": 618,
        "tieBreaker": "语数219/外语141"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 617,
        "tieBreaker": "语数243/外语110"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 597,
        "tieBreaker": "语数215/外语130"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 589,
        "tieBreaker": "语数202/外语114"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 582,
        "tieBreaker": "语数214/外语123"
      }
    ],
    "groups2025": [
      {
        "code": "124组",
        "name": "第124组",
        "score": 616,
        "tieBreaker": "语数225/外语122"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 610,
        "tieBreaker": "语数222/外语126"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 589,
        "tieBreaker": "语数221/外语134"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 587,
        "tieBreaker": "语数231/外语120"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 585,
        "tieBreaker": "语数213/外语118"
      }
    ],
    "coop2026": [
      {
        "code": "222组",
        "name": "第222组(中外合作办学或国际项目)",
        "score": 587
      },
      {
        "code": "224组",
        "name": "第224组(中外合作办学或国际项目)",
        "score": 582
      },
      {
        "code": "225组",
        "name": "第225组(中外合作办学或国际项目)",
        "score": 582
      },
      {
        "code": "223组",
        "name": "第223组(中外合作办学或国际项目)",
        "score": 537
      }
    ],
    "coop2025": [
      {
        "code": "223组",
        "name": "第223组(中外合作办学或国际项目)",
        "score": 590
      }
    ]
  },
  "厦门大学": {
    "universityKey": "厦门大学",
    "groups2026": [
      {
        "code": "114组",
        "name": "第114组",
        "score": 643,
        "tieBreaker": "语数244/外语132"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 641,
        "tieBreaker": "语数243/外语138"
      },
      {
        "code": "123组",
        "name": "第123组(厦门大学马来西亚分校)",
        "score": 601,
        "tieBreaker": "语数228/外语133",
        "remark": "外语成绩不低于120分"
      },
      {
        "code": "124组",
        "name": "第124组(厦门大学马来西亚分校)",
        "score": 592,
        "tieBreaker": "语数216/外语138",
        "remark": "外语成绩不低于120分"
      }
    ],
    "groups2025": [
      {
        "code": "115组",
        "name": "第115组",
        "score": 636,
        "tieBreaker": "语数240/外语134"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 634,
        "tieBreaker": "语数236/外语130"
      },
      {
        "code": "117组",
        "name": "第117组(厦门大学马来西亚分校)",
        "score": 589,
        "tieBreaker": "语数228/外语126",
        "remark": "外语成绩不低于120分"
      },
      {
        "code": "118组",
        "name": "第118组(厦门大学马来西亚分校)",
        "score": 585,
        "tieBreaker": "语数227/外语122",
        "remark": "外语成绩不低于120分"
      }
    ]
  },
  "合肥工业大学": {
    "universityKey": "合肥工业大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 619,
        "tieBreaker": "语数235/外语125"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 603,
        "tieBreaker": "语数219/外语125"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 612,
        "tieBreaker": "语数235/外语112"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 591,
        "tieBreaker": "语数237/外语118"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 563
      }
    ],
    "coop2025": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 558
      }
    ]
  },
  "合肥工业大学(宣城校区)": {
    "universityKey": "合肥工业大学(宣城校区)",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 607,
        "tieBreaker": "语数229/外语118"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 587,
        "tieBreaker": "语数220/外语117"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 600,
        "tieBreaker": "语数216/外语115"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 563,
        "tieBreaker": "语数217/外语120"
      }
    ]
  },
  "吉林大学": {
    "universityKey": "吉林大学",
    "groups2026": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 639,
        "tieBreaker": "语数266/外语129"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 632,
        "tieBreaker": "语数228/外语133"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 631,
        "tieBreaker": "语数224/外语144"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 631,
        "tieBreaker": "语数234/外语134"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 629,
        "tieBreaker": "语数231/外语137"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 629,
        "tieBreaker": "语数231/外语128"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 627,
        "tieBreaker": "语数237/外语133"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 626,
        "tieBreaker": "语数246/外语134"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 624,
        "tieBreaker": "语数237/外语112"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 621,
        "tieBreaker": "语数231/外语130"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 617,
        "tieBreaker": "语数235/外语114"
      }
    ],
    "groups2025": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 633,
        "tieBreaker": "语数252/外语129"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 629,
        "tieBreaker": "语数233/外语132"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 629,
        "tieBreaker": "语数229/外语128"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 627,
        "tieBreaker": "语数246/外语123"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 621,
        "tieBreaker": "语数238/外语123"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 615,
        "tieBreaker": "语数241/外语131"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 613,
        "tieBreaker": "语数249/外语97"
      }
    ]
  },
  "同济大学": {
    "universityKey": "同济大学",
    "groups2026": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 659,
        "tieBreaker": "语数251/外语136"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 653,
        "tieBreaker": "语数246/外语135"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 649,
        "tieBreaker": "语数235/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 654,
        "tieBreaker": "语数242/外语139"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 646,
        "tieBreaker": "语数245/外语134"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 639,
        "tieBreaker": "语数244/外语132"
      }
    ],
    "coop2026": [
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 644
      }
    ],
    "coop2025": [
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 643
      }
    ]
  },
  "哈尔滨工业大学": {
    "universityKey": "哈尔滨工业大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 672,
        "tieBreaker": "语数255/外语140"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 674,
        "tieBreaker": "语数259/外语138"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 666,
        "tieBreaker": "语数248/外语136"
      }
    ],
    "coop2026": [
      {
        "code": "202组",
        "name": "第202组(中外合作办学或国际项目)",
        "score": 631
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 628
      },
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 626
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 619
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 617
      },
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 606
      }
    ],
    "coop2025": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 630
      },
      {
        "code": "202组",
        "name": "第202组(中外合作办学或国际项目)",
        "score": 625
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 614
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 613
      },
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 603
      }
    ]
  },
  "哈尔滨工业大学(威海)": {
    "universityKey": "哈尔滨工业大学(威海)",
    "groups2026": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 648,
        "tieBreaker": "语数236/外语141"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 643,
        "tieBreaker": "语数234/外语143"
      }
    ],
    "groups2025": [
      {
        "code": "101组",
        "name": "第101组",
        "score": 642,
        "tieBreaker": "语数247/外语129"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 635,
        "tieBreaker": "语数244/外语126"
      }
    ],
    "coop2026": [
      {
        "code": "202组",
        "name": "第202组(中外合作办学或国际项目)",
        "score": 620
      }
    ],
    "coop2025": [
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 610
      }
    ]
  },
  "哈尔滨工业大学(深圳)": {
    "universityKey": "哈尔滨工业大学(深圳)",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 666,
        "tieBreaker": "语数262/外语131"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 652,
        "tieBreaker": "语数249/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 659,
        "tieBreaker": "语数253/外语135"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 639
      }
    ]
  },
  "哈尔滨工程大学": {
    "universityKey": "哈尔滨工程大学",
    "groups2026": [
      {
        "code": "116组",
        "name": "第116组",
        "score": 638,
        "tieBreaker": "语数241/外语124"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 636,
        "tieBreaker": "语数242/外语134"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 634,
        "tieBreaker": "语数230/外语139"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 632,
        "tieBreaker": "语数226/外语128"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 631,
        "tieBreaker": "语数236/外语132"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 631,
        "tieBreaker": "语数230/外语132"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 631,
        "tieBreaker": "语数222/外语133"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 631,
        "tieBreaker": "语数223/外语140"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 630,
        "tieBreaker": "语数231/外语132"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 629,
        "tieBreaker": "语数230/外语131"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 629,
        "tieBreaker": "语数232/外语131"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 627,
        "tieBreaker": "语数233/外语130"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 626,
        "tieBreaker": "语数228/外语132"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 623,
        "tieBreaker": "语数232/外语125"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 623,
        "tieBreaker": "语数233/外语129"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 635,
        "tieBreaker": "语数239/外语137"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 629,
        "tieBreaker": "语数231/外语131"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 628,
        "tieBreaker": "语数238/外语122"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 626,
        "tieBreaker": "语数244/外语119"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 626,
        "tieBreaker": "语数233/外语129"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 625,
        "tieBreaker": "语数241/外语125"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 625,
        "tieBreaker": "语数228/外语124"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 624,
        "tieBreaker": "语数240/外语122"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 623,
        "tieBreaker": "语数231/外语125"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 622,
        "tieBreaker": "语数250/外语127"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 620,
        "tieBreaker": "语数240/外语131"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 616,
        "tieBreaker": "语数221/外语130"
      }
    ],
    "coop2026": [
      {
        "code": "223组",
        "name": "第223组(中外合作办学或国际项目)",
        "score": 595
      },
      {
        "code": "221组",
        "name": "第221组(中外合作办学或国际项目)",
        "score": 587
      },
      {
        "code": "222组",
        "name": "第222组(中外合作办学或国际项目)",
        "score": 567
      }
    ],
    "coop2025": [
      {
        "code": "216组",
        "name": "第216组(中外合作办学或国际项目)",
        "score": 591
      }
    ]
  },
  "四川农业大学": {
    "universityKey": "四川农业大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 579,
        "tieBreaker": "语数218/外语117"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 572,
        "tieBreaker": "语数215/外语117"
      },
      {
        "code": "101组",
        "name": "第101组",
        "score": 567,
        "tieBreaker": "语数198/外语122"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 573,
        "tieBreaker": "语数223/外语109"
      },
      {
        "code": "101组",
        "name": "第101组",
        "score": 565,
        "tieBreaker": "语数214/外语111"
      }
    ]
  },
  "四川大学": {
    "universityKey": "四川大学",
    "groups2026": [
      {
        "code": "114组",
        "name": "第114组",
        "score": 666,
        "tieBreaker": "语数240/外语142"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 658,
        "tieBreaker": "语数252/外语137"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 641,
        "tieBreaker": "语数236/外语130"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 639,
        "tieBreaker": "语数229/外语143"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 630,
        "tieBreaker": "语数242/外语125"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 625,
        "tieBreaker": "语数226/外语136"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 624,
        "tieBreaker": "语数226/外语139"
      },
      {
        "code": "123组",
        "name": "第123组",
        "score": 615,
        "tieBreaker": "语数222/外语130"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 594,
        "tieBreaker": "语数219/外语126"
      }
    ],
    "groups2025": [
      {
        "code": "113组",
        "name": "第113组",
        "score": 671,
        "tieBreaker": "语数252/外语137"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 660,
        "tieBreaker": "语数251/外语133"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 636,
        "tieBreaker": "语数238/外语140"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 619,
        "tieBreaker": "语数238/外语126"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 576,
        "tieBreaker": "语数193/外语119"
      }
    ],
    "coop2026": [
      {
        "code": "217组",
        "name": "第217组(中外合作办学或国际项目)",
        "score": 614
      }
    ]
  },
  "国防科技大学": {
    "universityKey": "国防科技大学",
    "groups2026": [
      {
        "code": "111组",
        "name": "第111组",
        "score": 652,
        "tieBreaker": "语数245/外语136",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      }
    ],
    "groups2025": [
      {
        "code": "111组",
        "name": "第111组",
        "score": 645,
        "tieBreaker": "语数245/外语122",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      }
    ]
  },
  "复旦大学": {
    "universityKey": "复旦大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 677,
        "tieBreaker": "语数260/外语139"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 669,
        "tieBreaker": "语数261/外语135"
      }
    ]
  },
  "大连海事大学": {
    "universityKey": "大连海事大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 605,
        "tieBreaker": "语数233/外语120"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 592,
        "tieBreaker": "语数221/外语120"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 602,
        "tieBreaker": "语数229/外语124"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 592,
        "tieBreaker": "语数232/外语106"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 581
      }
    ],
    "coop2025": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 586
      }
    ]
  },
  "大连理工大学": {
    "universityKey": "大连理工大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 647,
        "tieBreaker": "语数233/外语137"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 636,
        "tieBreaker": "语数253/外语132"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 611
      },
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 606
      }
    ],
    "coop2025": [
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 609
      },
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 604
      }
    ]
  },
  "大连理工大学(盘锦校区)": {
    "universityKey": "大连理工大学(盘锦校区)",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 610,
        "tieBreaker": "语数221/外语140"
      },
      {
        "code": "101组",
        "name": "第101组",
        "score": 606,
        "tieBreaker": "语数235/外语131"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 609,
        "tieBreaker": "语数227/外语138"
      },
      {
        "code": "101组",
        "name": "第101组",
        "score": 606,
        "tieBreaker": "语数223/外语135"
      }
    ],
    "coop2026": [
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 600
      },
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 583
      }
    ],
    "coop2025": [
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 572
      }
    ]
  },
  "天津中医药大学": {
    "universityKey": "天津中医药大学",
    "groups2026": [
      {
        "code": "112组",
        "name": "第112组",
        "score": 572,
        "tieBreaker": "语数207/外语117"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 571,
        "tieBreaker": "语数217/外语124"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 553,
        "tieBreaker": "语数216/外语101"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 547,
        "tieBreaker": "语数200/外语118"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 547,
        "tieBreaker": "语数215/外语113"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 545,
        "tieBreaker": "语数202/外语121"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 539,
        "tieBreaker": "语数221/外语97"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 574,
        "tieBreaker": "语数224/外语124"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 552,
        "tieBreaker": "语数212/外语97"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 549,
        "tieBreaker": "语数211/外语122"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 549,
        "tieBreaker": "语数216/外语113"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 541,
        "tieBreaker": "语数206/外语114"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 532,
        "tieBreaker": "语数218/外语129"
      }
    ],
    "coop2026": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 516,
        "remark": "英语成绩不低于110分"
      }
    ],
    "coop2025": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 526,
        "remark": "英语成绩不低于110分"
      }
    ]
  },
  "天津医科大学": {
    "universityKey": "天津医科大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 647,
        "tieBreaker": "语数237/外语135"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 643,
        "tieBreaker": "语数245/外语135"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 628,
        "tieBreaker": "语数225/外语139"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 614,
        "tieBreaker": "语数219/外语139"
      },
      {
        "code": "101组",
        "name": "第101组",
        "score": 602,
        "tieBreaker": "语数219/外语127"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 602,
        "tieBreaker": "语数208/外语129"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 638,
        "tieBreaker": "语数246/外语136"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 625,
        "tieBreaker": "语数245/外语129"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 616,
        "tieBreaker": "语数225/外语139"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 599,
        "tieBreaker": "语数237/外语123"
      },
      {
        "code": "101组",
        "name": "第101组",
        "score": 596,
        "tieBreaker": "语数219/外语126"
      }
    ]
  },
  "天津大学": {
    "universityKey": "天津大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 648,
        "tieBreaker": "语数241/外语138"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 639,
        "tieBreaker": "语数225/外语137"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 639
      },
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 627
      }
    ]
  },
  "天津工业大学": {
    "universityKey": "天津工业大学",
    "groups2026": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 599,
        "tieBreaker": "语数227/外语127"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 591,
        "tieBreaker": "语数237/外语114"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 571,
        "tieBreaker": "语数212/外语101"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 567,
        "tieBreaker": "语数210/外语118"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 585,
        "tieBreaker": "语数237/外语121"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 567,
        "tieBreaker": "语数229/外语115"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 561,
        "tieBreaker": "语数204/外语139"
      }
    ],
    "coop2026": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 584
      }
    ],
    "coop2025": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 577
      }
    ]
  },
  "太原理工大学": {
    "universityKey": "太原理工大学",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 611,
        "tieBreaker": "语数232/外语129"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 611,
        "tieBreaker": "语数243/外语113"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 609,
        "tieBreaker": "语数235/外语125"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 608,
        "tieBreaker": "语数226/外语128"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 605,
        "tieBreaker": "语数223/外语123"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 604,
        "tieBreaker": "语数229/外语116"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 602,
        "tieBreaker": "语数219/外语127"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 599,
        "tieBreaker": "语数229/外语126"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 586,
        "tieBreaker": "语数198/外语137"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 579,
        "tieBreaker": "语数207/外语127"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 550,
        "tieBreaker": "语数201/外语124"
      }
    ],
    "groups2025": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 588,
        "tieBreaker": "语数208/外语126"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 576,
        "tieBreaker": "语数216/外语112"
      }
    ],
    "coop2026": [
      {
        "code": "217组",
        "name": "第217组(中外合作办学或国际项目)",
        "score": 585
      }
    ],
    "coop2025": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 579,
        "remark": "要求英语语种"
      }
    ]
  },
  "宁夏大学": {
    "universityKey": "宁夏大学",
    "groups2026": [
      {
        "code": "126组",
        "name": "第126组",
        "score": 596,
        "tieBreaker": "语数236/外语108"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 593,
        "tieBreaker": "语数215/外语118"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 591,
        "tieBreaker": "语数212/外语120"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 589,
        "tieBreaker": "语数222/外语124"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 584,
        "tieBreaker": "语数217/外语118"
      },
      {
        "code": "125组",
        "name": "第125组",
        "score": 584,
        "tieBreaker": "语数203/外语128"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 583,
        "tieBreaker": "语数224/外语89"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 581,
        "tieBreaker": "语数222/外语120"
      },
      {
        "code": "124组",
        "name": "第124组",
        "score": 577,
        "tieBreaker": "语数216/外语107"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 576,
        "tieBreaker": "语数215/外语119"
      },
      {
        "code": "123组",
        "name": "第123组",
        "score": 571,
        "tieBreaker": "语数224/外语102"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 570,
        "tieBreaker": "语数209/外语116"
      },
      {
        "code": "127组",
        "name": "第127组",
        "score": 569,
        "tieBreaker": "语数212/外语104"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 564,
        "tieBreaker": "语数184/外语123"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 563,
        "tieBreaker": "语数196/外语122"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 556,
        "tieBreaker": "语数198/外语121"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 555,
        "tieBreaker": "语数197/外语118"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 549,
        "tieBreaker": "语数213/外语115"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 548,
        "tieBreaker": "语数192/外语110"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 546,
        "tieBreaker": "语数198/外语115"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 545,
        "tieBreaker": "语数212/外语75"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 542,
        "tieBreaker": "语数213/外语101"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 574,
        "tieBreaker": "语数221/外语106"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 550,
        "tieBreaker": "语数226/外语87"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 549,
        "tieBreaker": "语数223/外语94"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 542,
        "tieBreaker": "语数213/外语104"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 537,
        "tieBreaker": "语数203/外语117"
      }
    ]
  },
  "宁波大学": {
    "universityKey": "宁波大学",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 592,
        "tieBreaker": "语数204/外语134"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 572,
        "tieBreaker": "语数211/外语129"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 596,
        "tieBreaker": "语数225/外语118"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 576,
        "tieBreaker": "语数223/外语96"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 561,
        "tieBreaker": "语数224/外语108"
      }
    ],
    "coop2026": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 580
      },
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 521
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 514
      }
    ],
    "coop2025": [
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 577
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 516
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 511
      }
    ]
  },
  "安徽大学": {
    "universityKey": "安徽大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 610,
        "tieBreaker": "语数226/外语126"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 577,
        "tieBreaker": "语数223/外语130"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 597,
        "tieBreaker": "语数236/外语119"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 586,
        "tieBreaker": "语数225/外语121"
      }
    ],
    "coop2026": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 567,
        "remark": "外语成绩不低于115分"
      }
    ],
    "coop2025": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 550,
        "remark": "外语成绩不低于115分"
      }
    ]
  },
  "对外经济贸易大学": {
    "universityKey": "对外经济贸易大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 624,
        "tieBreaker": "语数248/外语124"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 618,
        "tieBreaker": "语数229/外语137"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 619,
        "tieBreaker": "语数242/外语131"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 616,
        "tieBreaker": "语数233/外语132"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 599
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 596
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 584
      }
    ]
  },
  "山东大学": {
    "universityKey": "山东大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 640,
        "tieBreaker": "语数239/外语137"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 630,
        "tieBreaker": "语数230/外语140"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 625,
        "tieBreaker": "语数235/外语113"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 625,
        "tieBreaker": "语数232/外语115"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 622,
        "tieBreaker": "语数222/外语140"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 632,
        "tieBreaker": "语数228/外语133"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 629,
        "tieBreaker": "语数245/外语118"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 627,
        "tieBreaker": "语数246/外语136"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 622,
        "tieBreaker": "语数247/外语130"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 618,
        "tieBreaker": "语数229/外语120"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 616,
        "tieBreaker": "语数227/外语128"
      }
    ]
  },
  "山东大学(威海)": {
    "universityKey": "山东大学(威海)",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 622,
        "tieBreaker": "语数238/外语130"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 615,
        "tieBreaker": "语数247/外语115"
      }
    ],
    "coop2026": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 584
      }
    ]
  },
  "山西大学": {
    "universityKey": "山西大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 561,
        "tieBreaker": "语数214/外语115"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 545,
        "tieBreaker": "语数204/外语115"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 543,
        "tieBreaker": "语数213/外语78"
      }
    ]
  },
  "广州中医药大学": {
    "universityKey": "广州中医药大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 584,
        "tieBreaker": "语数214/外语119"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 565,
        "tieBreaker": "语数211/外语111"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 563,
        "tieBreaker": "语数197/外语142"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 559,
        "tieBreaker": "语数180/外语134"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 579,
        "tieBreaker": "语数209/外语128"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 562,
        "tieBreaker": "语数226/外语115"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 556,
        "tieBreaker": "语数210/外语125"
      }
    ]
  },
  "广州医科大学": {
    "universityKey": "广州医科大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 614,
        "tieBreaker": "语数232/外语134"
      },
      {
        "code": "101组",
        "name": "第101组",
        "score": 584,
        "tieBreaker": "语数221/外语98"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 577,
        "tieBreaker": "语数225/外语98"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 564,
        "tieBreaker": "语数204/外语123"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 601,
        "tieBreaker": "语数225/外语121"
      },
      {
        "code": "101组",
        "name": "第101组",
        "score": 571,
        "tieBreaker": "语数219/外语135"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 562,
        "tieBreaker": "语数227/外语123"
      }
    ]
  },
  "广西大学": {
    "universityKey": "广西大学",
    "groups2026": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 599,
        "tieBreaker": "语数225/外语123"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 579,
        "tieBreaker": "语数216/外语89"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 576,
        "tieBreaker": "语数223/外语115"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 544,
        "tieBreaker": "语数195/外语96"
      }
    ],
    "groups2025": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 575,
        "tieBreaker": "语数218/外语119"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 568,
        "tieBreaker": "语数213/外语105"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 567,
        "tieBreaker": "语数225/外语111"
      }
    ]
  },
  "延边大学": {
    "universityKey": "延边大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 567,
        "tieBreaker": "语数216/外语103"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 554,
        "tieBreaker": "语数204/外语111"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 546,
        "tieBreaker": "语数184/外语121"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 552,
        "tieBreaker": "语数209/外语127"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 551,
        "tieBreaker": "语数204/外语116"
      }
    ]
  },
  "成都中医药大学": {
    "universityKey": "成都中医药大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 583,
        "tieBreaker": "语数215/外语111"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 563,
        "tieBreaker": "语数211/外语130"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 560,
        "tieBreaker": "语数208/外语113"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 553,
        "tieBreaker": "语数203/外语87"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 545,
        "tieBreaker": "语数201/外语110"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 581,
        "tieBreaker": "语数216/外语128"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 571,
        "tieBreaker": "语数227/外语121"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 555,
        "tieBreaker": "语数228/外语97"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 545,
        "tieBreaker": "语数224/外语110"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 540,
        "tieBreaker": "语数217/外语113"
      }
    ],
    "coop2026": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 504
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 490
      },
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 486
      }
    ],
    "coop2025": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 499
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 495
      },
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 488
      }
    ]
  },
  "成都理工大学": {
    "universityKey": "成都理工大学",
    "groups2026": [
      {
        "code": "115组",
        "name": "第115组",
        "score": 605,
        "tieBreaker": "语数226/外语123"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 588,
        "tieBreaker": "语数204/外语122"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 583,
        "tieBreaker": "语数209/外语125"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 573,
        "tieBreaker": "语数212/外语100"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 569,
        "tieBreaker": "语数217/外语95"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 560,
        "tieBreaker": "语数201/外语114"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 557,
        "tieBreaker": "语数208/外语110"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 553,
        "tieBreaker": "语数201/外语98"
      }
    ],
    "groups2025": [
      {
        "code": "116组",
        "name": "第116组",
        "score": 598,
        "tieBreaker": "语数242/外语97"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 597,
        "tieBreaker": "语数239/外语118"
      },
      {
        "code": "124组",
        "name": "第124组",
        "score": 594,
        "tieBreaker": "语数203/外语134"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 589,
        "tieBreaker": "语数226/外语111"
      },
      {
        "code": "125组",
        "name": "第125组",
        "score": 573,
        "tieBreaker": "语数226/外语121"
      },
      {
        "code": "126组",
        "name": "第126组",
        "score": 573,
        "tieBreaker": "语数218/外语109"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 572,
        "tieBreaker": "语数199/外语121"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 572,
        "tieBreaker": "语数221/外语116"
      },
      {
        "code": "123组",
        "name": "第123组",
        "score": 567,
        "tieBreaker": "语数204/外语123"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 566,
        "tieBreaker": "语数223/外语126",
        "remark": "要求英语语种"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 566,
        "tieBreaker": "语数207/外语125"
      },
      {
        "code": "128组",
        "name": "第128组",
        "score": 565,
        "tieBreaker": "语数213/外语120"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 560,
        "tieBreaker": "语数206/外语104"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 558,
        "tieBreaker": "语数203/外语115"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 546,
        "tieBreaker": "语数217/外语103"
      },
      {
        "code": "129组",
        "name": "第129组",
        "score": 543,
        "tieBreaker": "语数214/外语133"
      },
      {
        "code": "130组",
        "name": "第130组",
        "score": 480,
        "tieBreaker": "语数212/外语75"
      }
    ],
    "coop2026": [
      {
        "code": "221组",
        "name": "第221组(中外合作办学或国际项目)",
        "score": 570
      },
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 534
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 533
      }
    ],
    "coop2025": [
      {
        "code": "227组",
        "name": "第227组(中外合作办学或国际项目)",
        "score": 566
      },
      {
        "code": "215组",
        "name": "第215组(中外合作办学或国际项目)",
        "score": 538
      }
    ]
  },
  "新疆大学": {
    "universityKey": "新疆大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 569,
        "tieBreaker": "语数228/外语108"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 564,
        "tieBreaker": "语数220/外语115"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 547,
        "tieBreaker": "语数206/外语126"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 539,
        "tieBreaker": "语数206/外语109"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 527,
        "tieBreaker": "语数217/外语94"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 560,
        "tieBreaker": "语数217/外语110"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 548,
        "tieBreaker": "语数217/外语100"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 539,
        "tieBreaker": "语数187/外语132"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 539,
        "tieBreaker": "语数220/外语103"
      }
    ]
  },
  "暨南大学": {
    "universityKey": "暨南大学",
    "groups2026": [
      {
        "code": "115组",
        "name": "第115组",
        "score": 624,
        "tieBreaker": "语数222/外语138"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 624,
        "tieBreaker": "语数229/外语124"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 622,
        "tieBreaker": "语数229/外语120"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 616,
        "tieBreaker": "语数225/外语122"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 607,
        "tieBreaker": "语数218/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "115组",
        "name": "第115组",
        "score": 622,
        "tieBreaker": "语数218/外语138"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 617,
        "tieBreaker": "语数244/外语130"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 608,
        "tieBreaker": "语数231/外语124"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 605,
        "tieBreaker": "语数225/外语123"
      }
    ],
    "coop2026": [
      {
        "code": "217组",
        "name": "第217组(中外合作办学或国际项目)",
        "score": 584
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 580
      }
    ],
    "coop2025": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 584
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 583
      }
    ]
  },
  "武汉大学": {
    "universityKey": "武汉大学",
    "groups2026": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 655,
        "tieBreaker": "语数254/外语136"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 651,
        "tieBreaker": "语数232/外语139"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 642,
        "tieBreaker": "语数247/外语125"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 640,
        "tieBreaker": "语数235/外语124"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 680,
        "tieBreaker": "语数262/外语138"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 653,
        "tieBreaker": "语数245/外语138"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 646,
        "tieBreaker": "语数241/外语131"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 645,
        "tieBreaker": "语数231/外语139"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 643,
        "tieBreaker": "语数256/外语130"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 639,
        "tieBreaker": "语数238/外语141"
      }
    ],
    "coop2026": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 622
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 609
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 606
      }
    ]
  },
  "武汉理工大学": {
    "universityKey": "武汉理工大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 637,
        "tieBreaker": "语数239/外语135"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 637,
        "tieBreaker": "语数237/外语134"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 636,
        "tieBreaker": "语数246/外语124"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 633,
        "tieBreaker": "语数237/外语131"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 630,
        "tieBreaker": "语数226/外语134"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 615,
        "tieBreaker": "语数222/外语141"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 637,
        "tieBreaker": "语数244/外语129"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 631,
        "tieBreaker": "语数240/外语122"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 630,
        "tieBreaker": "语数237/外语128"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 624,
        "tieBreaker": "语数240/外语120"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 611,
        "tieBreaker": "语数235/外语121"
      }
    ],
    "coop2026": [
      {
        "code": "215组",
        "name": "第215组(中外合作办学或国际项目)",
        "score": 612
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 603
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 598
      },
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 590
      }
    ],
    "coop2025": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 606
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 596
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 596
      }
    ]
  },
  "江南大学": {
    "universityKey": "江南大学",
    "groups2026": [
      {
        "code": "115组",
        "name": "第115组",
        "score": 624,
        "tieBreaker": "语数223/外语133"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 623,
        "tieBreaker": "语数227/外语136"
      },
      {
        "code": "125组",
        "name": "第125组",
        "score": 623,
        "tieBreaker": "语数224/外语128"
      },
      {
        "code": "126组",
        "name": "第126组",
        "score": 622,
        "tieBreaker": "语数225/外语135"
      },
      {
        "code": "130组",
        "name": "第130组",
        "score": 622,
        "tieBreaker": "语数240/外语129"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 621,
        "tieBreaker": "语数244/外语115"
      },
      {
        "code": "129组",
        "name": "第129组",
        "score": 621,
        "tieBreaker": "语数231/外语129"
      },
      {
        "code": "131组",
        "name": "第131组",
        "score": 621,
        "tieBreaker": "语数220/外语135"
      },
      {
        "code": "132组",
        "name": "第132组",
        "score": 620,
        "tieBreaker": "语数241/外语134"
      },
      {
        "code": "133组",
        "name": "第133组",
        "score": 620,
        "tieBreaker": "语数243/外语135"
      },
      {
        "code": "128组",
        "name": "第128组",
        "score": 619,
        "tieBreaker": "语数242/外语127"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 616,
        "tieBreaker": "语数228/外语128"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 615,
        "tieBreaker": "语数221/外语138"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 613,
        "tieBreaker": "语数218/外语131"
      },
      {
        "code": "124组",
        "name": "第124组",
        "score": 613,
        "tieBreaker": "语数229/外语132"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 611,
        "tieBreaker": "语数215/外语125"
      },
      {
        "code": "127组",
        "name": "第127组",
        "score": 611,
        "tieBreaker": "语数240/外语116"
      },
      {
        "code": "134组",
        "name": "第134组",
        "score": 611,
        "tieBreaker": "语数224/外语136"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 609,
        "tieBreaker": "语数226/外语120"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 608,
        "tieBreaker": "语数221/外语129"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 608,
        "tieBreaker": "语数225/外语131"
      },
      {
        "code": "123组",
        "name": "第123组",
        "score": 601,
        "tieBreaker": "语数227/外语124"
      }
    ],
    "groups2025": [
      {
        "code": "128组",
        "name": "第128组",
        "score": 633,
        "tieBreaker": "语数234/外语128"
      },
      {
        "code": "132组",
        "name": "第132组",
        "score": 617,
        "tieBreaker": "语数233/外语125"
      },
      {
        "code": "123组",
        "name": "第123组",
        "score": 616,
        "tieBreaker": "语数237/外语130"
      },
      {
        "code": "124组",
        "name": "第124组",
        "score": 615,
        "tieBreaker": "语数231/外语133"
      },
      {
        "code": "127组",
        "name": "第127组",
        "score": 613,
        "tieBreaker": "语数230/外语126"
      },
      {
        "code": "129组",
        "name": "第129组",
        "score": 613,
        "tieBreaker": "语数241/外语124"
      },
      {
        "code": "131组",
        "name": "第131组",
        "score": 613,
        "tieBreaker": "语数221/外语124"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 612,
        "tieBreaker": "语数222/外语127"
      },
      {
        "code": "133组",
        "name": "第133组",
        "score": 612,
        "tieBreaker": "语数217/外语132"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 611,
        "tieBreaker": "语数228/外语128"
      },
      {
        "code": "130组",
        "name": "第130组",
        "score": 611,
        "tieBreaker": "语数225/外语118"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 609,
        "tieBreaker": "语数244/外语103"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 605,
        "tieBreaker": "语数222/外语132"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 604,
        "tieBreaker": "语数231/外语127"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 603,
        "tieBreaker": "语数222/外语133"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 603,
        "tieBreaker": "语数231/外语118"
      },
      {
        "code": "126组",
        "name": "第126组",
        "score": 603,
        "tieBreaker": "语数232/外语114"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 601,
        "tieBreaker": "语数232/外语136"
      },
      {
        "code": "125组",
        "name": "第125组",
        "score": 593,
        "tieBreaker": "语数228/外语125"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 575,
        "tieBreaker": "语数225/外语109"
      }
    ],
    "coop2026": [
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 584
      }
    ],
    "coop2025": [
      {
        "code": "215组",
        "name": "第215组(中外合作办学或国际项目)",
        "score": 585
      }
    ]
  },
  "河北工业大学": {
    "universityKey": "河北工业大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 616,
        "tieBreaker": "语数232/外语124"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 611,
        "tieBreaker": "语数225/外语135"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 605,
        "tieBreaker": "语数233/外语125"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 595,
        "tieBreaker": "语数231/外语121"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 591,
        "tieBreaker": "语数226/外语122"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 589,
        "tieBreaker": "语数224/外语112"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 574,
        "tieBreaker": "语数205/外语117"
      },
      {
        "code": "105组",
        "name": "第105组(河北工业大学芬兰校区)",
        "score": 562,
        "tieBreaker": "语数216/外语115"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 603,
        "tieBreaker": "语数230/外语126"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 594,
        "tieBreaker": "语数213/外语118"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 592,
        "tieBreaker": "语数220/外语111"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 572,
        "tieBreaker": "语数234/外语117"
      },
      {
        "code": "105组",
        "name": "第105组(河北工业大学芬兰校区)",
        "score": 561,
        "tieBreaker": "语数217/外语109"
      }
    ],
    "coop2026": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 591
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 562
      }
    ],
    "coop2025": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 590
      }
    ]
  },
  "河南大学": {
    "universityKey": "河南大学",
    "groups2026": [
      {
        "code": "116组",
        "name": "第116组",
        "score": 586,
        "tieBreaker": "语数214/外语119"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 578,
        "tieBreaker": "语数210/外语118"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 563,
        "tieBreaker": "语数228/外语106"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 561,
        "tieBreaker": "语数208/外语101"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 554,
        "tieBreaker": "语数198/外语100"
      }
    ],
    "groups2025": [
      {
        "code": "120组",
        "name": "第120组",
        "score": 583,
        "tieBreaker": "语数225/外语106"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 577,
        "tieBreaker": "语数209/外语120"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 572,
        "tieBreaker": "语数237/外语96"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 566,
        "tieBreaker": "语数226/外语109"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 558,
        "tieBreaker": "语数216/外语129"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 554,
        "tieBreaker": "语数205/外语123"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 548,
        "tieBreaker": "语数192/外语126"
      }
    ],
    "coop2026": [
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 558
      },
      {
        "code": "218组",
        "name": "第218组(中外合作办学或国际项目)",
        "score": 545
      },
      {
        "code": "219组",
        "name": "第219组(中外合作办学或国际项目)",
        "score": 542
      },
      {
        "code": "220组",
        "name": "第220组(中外合作办学或国际项目)",
        "score": 535
      },
      {
        "code": "217组",
        "name": "第217组(中外合作办学或国际项目)",
        "score": 496
      }
    ],
    "coop2025": [
      {
        "code": "222组",
        "name": "第222组(中外合作办学或国际项目)",
        "score": 561
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 529
      },
      {
        "code": "218组",
        "name": "第218组(中外合作办学或国际项目)",
        "score": 522
      }
    ]
  },
  "河海大学": {
    "universityKey": "河海大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 626,
        "tieBreaker": "语数242/外语130"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 607,
        "tieBreaker": "语数211/外语139"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 604,
        "tieBreaker": "语数209/外语131"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 604,
        "tieBreaker": "语数216/外语132"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 600,
        "tieBreaker": "语数229/外语127"
      }
    ],
    "coop2026": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 568
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 567
      }
    ]
  },
  "浙江大学": {
    "universityKey": "浙江大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 678,
        "tieBreaker": "语数258/外语144"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 672,
        "tieBreaker": "语数246/外语139"
      }
    ]
  },
  "海军军医大学": {
    "universityKey": "海军军医大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 602,
        "tieBreaker": "语数225/外语123",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 600,
        "tieBreaker": "语数235/外语111",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 590,
        "tieBreaker": "语数206/外语133",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 598,
        "tieBreaker": "语数233/外语137",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 596,
        "tieBreaker": "语数220/外语124",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 584,
        "tieBreaker": "语数228/外语116",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      }
    ]
  },
  "海南大学": {
    "universityKey": "海南大学",
    "groups2026": [
      {
        "code": "122组",
        "name": "第122组",
        "score": 605,
        "tieBreaker": "语数229/外语110"
      },
      {
        "code": "121组",
        "name": "第121组",
        "score": 594,
        "tieBreaker": "语数226/外语120"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 588,
        "tieBreaker": "语数229/外语122"
      },
      {
        "code": "123组",
        "name": "第123组",
        "score": 585,
        "tieBreaker": "语数223/外语118"
      },
      {
        "code": "126组",
        "name": "第126组",
        "score": 585,
        "tieBreaker": "语数217/外语127"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 577,
        "tieBreaker": "语数216/外语124"
      }
    ],
    "groups2025": [
      {
        "code": "120组",
        "name": "第120组",
        "score": 598,
        "tieBreaker": "语数232/外语123"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 578,
        "tieBreaker": "语数234/外语130"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 575,
        "tieBreaker": "语数219/外语128"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 573,
        "tieBreaker": "语数228/外语111"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 570,
        "tieBreaker": "语数215/外语108"
      }
    ],
    "coop2026": [
      {
        "code": "222组",
        "name": "第222组(中外合作办学或国际项目)",
        "score": 577
      },
      {
        "code": "224组",
        "name": "第224组(中外合作办学或国际项目)",
        "score": 556
      },
      {
        "code": "220组",
        "name": "第220组(中外合作办学或国际项目)",
        "score": 541
      }
    ],
    "coop2025": [
      {
        "code": "221组",
        "name": "第221组(中外合作办学或国际项目)",
        "score": 569,
        "remark": "外语成绩不低于105分"
      },
      {
        "code": "223组",
        "name": "第223组(中外合作办学或国际项目)",
        "score": 537,
        "remark": "外语成绩不低于105分"
      },
      {
        "code": "218组",
        "name": "第218组(中外合作办学或国际项目)",
        "score": 462,
        "remark": "外语成绩不低于105分"
      }
    ]
  },
  "清华大学": {
    "universityKey": "清华大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 692,
        "tieBreaker": "语数269/外语141"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 685,
        "tieBreaker": "语数269/外语139"
      }
    ]
  },
  "湖南大学": {
    "universityKey": "湖南大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 634,
        "tieBreaker": "语数236/外语126"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 630,
        "tieBreaker": "语数237/外语123"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 624,
        "tieBreaker": "语数231/外语134"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 624,
        "tieBreaker": "语数238/外语132"
      }
    ]
  },
  "湖南师范大学": {
    "universityKey": "湖南师范大学",
    "groups2026": [
      {
        "code": "127组",
        "name": "第127组",
        "score": 611,
        "tieBreaker": "语数211/外语142"
      },
      {
        "code": "128组",
        "name": "第128组",
        "score": 585,
        "tieBreaker": "语数192/外语120"
      },
      {
        "code": "133组",
        "name": "第133组",
        "score": 585,
        "tieBreaker": "语数221/外语124"
      },
      {
        "code": "134组",
        "name": "第134组",
        "score": 579,
        "tieBreaker": "语数199/外语121"
      },
      {
        "code": "125组",
        "name": "第125组",
        "score": 573,
        "tieBreaker": "语数204/外语133"
      },
      {
        "code": "129组",
        "name": "第129组",
        "score": 572,
        "tieBreaker": "语数199/外语130"
      },
      {
        "code": "132组",
        "name": "第132组",
        "score": 566,
        "tieBreaker": "语数201/外语126"
      }
    ],
    "groups2025": [
      {
        "code": "145组",
        "name": "第145组",
        "score": 606,
        "tieBreaker": "语数218/外语123"
      },
      {
        "code": "146组",
        "name": "第146组",
        "score": 585,
        "tieBreaker": "语数215/外语124"
      },
      {
        "code": "152组",
        "name": "第152组",
        "score": 584,
        "tieBreaker": "语数221/外语122"
      },
      {
        "code": "151组",
        "name": "第151组",
        "score": 583,
        "tieBreaker": "语数220/外语128"
      },
      {
        "code": "143组",
        "name": "第143组",
        "score": 575,
        "tieBreaker": "语数211/外语119"
      },
      {
        "code": "147组",
        "name": "第147组",
        "score": 569,
        "tieBreaker": "语数216/外语133"
      },
      {
        "code": "150组",
        "name": "第150组",
        "score": 566,
        "tieBreaker": "语数226/外语126"
      }
    ]
  },
  "湘潭大学": {
    "universityKey": "湘潭大学",
    "groups2026": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 591,
        "tieBreaker": "语数227/外语132"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 567,
        "tieBreaker": "语数206/外语123"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 566,
        "tieBreaker": "语数221/外语117"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 563,
        "tieBreaker": "语数213/外语111"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 558,
        "tieBreaker": "语数199/外语122"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 586,
        "tieBreaker": "语数225/外语95"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 559,
        "tieBreaker": "语数206/外语128"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 556,
        "tieBreaker": "语数214/外语113"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 555,
        "tieBreaker": "语数220/外语121"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 551,
        "tieBreaker": "语数207/外语123"
      }
    ],
    "coop2026": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 570
      }
    ],
    "coop2025": [
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 562
      }
    ]
  },
  "电子科技大学": {
    "universityKey": "电子科技大学",
    "groups2026": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 655,
        "tieBreaker": "语数243/外语138"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 649,
        "tieBreaker": "语数236/外语141"
      }
    ],
    "groups2025": [
      {
        "code": "102组",
        "name": "第102组",
        "score": 645,
        "tieBreaker": "语数239/外语141"
      }
    ]
  },
  "石河子大学": {
    "universityKey": "石河子大学",
    "groups2026": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 569,
        "tieBreaker": "语数211/外语120"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 550,
        "tieBreaker": "语数222/外语95"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 537,
        "tieBreaker": "语数200/外语114"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 561,
        "tieBreaker": "语数222/外语129"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 524,
        "tieBreaker": "语数198/外语122"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 523,
        "tieBreaker": "语数205/外语84"
      }
    ]
  },
  "福州大学": {
    "universityKey": "福州大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 618,
        "tieBreaker": "语数227/外语133"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 598,
        "tieBreaker": "语数215/外语133"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 591,
        "tieBreaker": "语数233/外语108"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 605,
        "tieBreaker": "语数227/外语119"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 589,
        "tieBreaker": "语数214/外语126"
      }
    ],
    "coop2026": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 610
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 593
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 572
      }
    ],
    "coop2025": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 601
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 589
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 553
      }
    ]
  },
  "空军军医大学": {
    "universityKey": "空军军医大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 605,
        "tieBreaker": "语数224/外语118",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 599,
        "tieBreaker": "语数230/外语123",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 583,
        "tieBreaker": "语数206/外语125",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 607,
        "tieBreaker": "语数244/外语123",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 593,
        "tieBreaker": "语数218/外语128",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 585,
        "tieBreaker": "语数216/外语122",
        "remark": "中共党员或中共预备党员或共青团员，普通高中应届毕业生"
      }
    ]
  },
  "苏州大学": {
    "universityKey": "苏州大学",
    "groups2026": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 624,
        "tieBreaker": "语数229/外语133"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 621,
        "tieBreaker": "语数247/外语103"
      }
    ],
    "groups2025": [
      {
        "code": "108组",
        "name": "第108组",
        "score": 620,
        "tieBreaker": "语数228/外语132"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 614,
        "tieBreaker": "语数224/外语132"
      }
    ],
    "coop2026": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 593
      }
    ],
    "coop2025": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 589
      }
    ]
  },
  "西北农林科技大学": {
    "universityKey": "西北农林科技大学",
    "groups2026": [
      {
        "code": "113组",
        "name": "第113组",
        "score": 622,
        "tieBreaker": "语数235/外语127"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 619,
        "tieBreaker": "语数226/外语135"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 617,
        "tieBreaker": "语数222/外语141"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 613,
        "tieBreaker": "语数215/外语138"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 610,
        "tieBreaker": "语数227/外语127"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 610,
        "tieBreaker": "语数239/外语108"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 605,
        "tieBreaker": "语数228/外语122"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 603,
        "tieBreaker": "语数232/外语127"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 602,
        "tieBreaker": "语数225/外语127"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 601,
        "tieBreaker": "语数221/外语132"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 601,
        "tieBreaker": "语数217/外语126"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 601,
        "tieBreaker": "语数225/外语121"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 598,
        "tieBreaker": "语数207/外语138"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 596,
        "tieBreaker": "语数227/外语111"
      }
    ],
    "groups2025": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 606,
        "tieBreaker": "语数226/外语138"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 604,
        "tieBreaker": "语数234/外语128"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 603,
        "tieBreaker": "语数230/外语132"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 603,
        "tieBreaker": "语数233/外语113"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 600,
        "tieBreaker": "语数224/外语138"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 597,
        "tieBreaker": "语数233/外语123"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 596,
        "tieBreaker": "语数241/外语113"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 594,
        "tieBreaker": "语数205/外语128"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 575
      },
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 573
      }
    ],
    "coop2025": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 580
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 571
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 571
      }
    ]
  },
  "西北大学": {
    "universityKey": "西北大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 616,
        "tieBreaker": "语数228/外语122"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 597,
        "tieBreaker": "语数219/外语108"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 595,
        "tieBreaker": "语数222/外语120"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 591,
        "tieBreaker": "语数223/外语122"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 586,
        "tieBreaker": "语数218/外语131"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 597,
        "tieBreaker": "语数231/外语123"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 595,
        "tieBreaker": "语数225/外语134"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 590,
        "tieBreaker": "语数221/外语111"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 589,
        "tieBreaker": "语数227/外语132"
      }
    ],
    "coop2026": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 584
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 573
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 555
      }
    ],
    "coop2025": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 578
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 562
      }
    ]
  },
  "西北工业大学": {
    "universityKey": "西北工业大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 649,
        "tieBreaker": "语数252/外语139"
      }
    ],
    "groups2025": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 644,
        "tieBreaker": "语数245/外语133"
      }
    ],
    "coop2026": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 634
      },
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 624
      }
    ],
    "coop2025": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 621
      }
    ]
  },
  "西南交通大学": {
    "universityKey": "西南交通大学",
    "groups2026": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 626,
        "tieBreaker": "语数222/外语130"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 625,
        "tieBreaker": "语数236/外语129"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 624,
        "tieBreaker": "语数240/外语112"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 622,
        "tieBreaker": "语数230/外语135"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 621,
        "tieBreaker": "语数225/外语123"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 617,
        "tieBreaker": "语数245/外语108"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 611,
        "tieBreaker": "语数221/外语127"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 609,
        "tieBreaker": "语数225/外语126"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 608,
        "tieBreaker": "语数225/外语134"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 605,
        "tieBreaker": "语数218/外语127"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 593,
        "tieBreaker": "语数223/外语123"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 591,
        "tieBreaker": "语数217/外语128"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 601,
        "tieBreaker": "语数217/外语135"
      }
    ],
    "coop2026": [
      {
        "code": "218组",
        "name": "第218组(中外合作办学或国际项目)",
        "score": 571
      },
      {
        "code": "219组",
        "name": "第219组(中外合作办学或国际项目)",
        "score": 544
      }
    ],
    "coop2025": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 562
      },
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 549
      }
    ]
  },
  "西南大学": {
    "universityKey": "西南大学",
    "groups2026": [
      {
        "code": "132组",
        "name": "第132组",
        "score": 616,
        "tieBreaker": "语数213/外语133"
      },
      {
        "code": "128组",
        "name": "第128组",
        "score": 613,
        "tieBreaker": "语数215/外语139"
      },
      {
        "code": "129组",
        "name": "第129组",
        "score": 612,
        "tieBreaker": "语数230/外语128"
      },
      {
        "code": "138组",
        "name": "第138组",
        "score": 606,
        "tieBreaker": "语数221/外语136"
      },
      {
        "code": "130组",
        "name": "第130组",
        "score": 604,
        "tieBreaker": "语数206/外语131"
      },
      {
        "code": "140组",
        "name": "第140组",
        "score": 600,
        "tieBreaker": "语数214/外语132"
      },
      {
        "code": "139组",
        "name": "第139组",
        "score": 589,
        "tieBreaker": "语数221/外语128"
      },
      {
        "code": "131组",
        "name": "第131组",
        "score": 580,
        "tieBreaker": "语数217/外语131"
      },
      {
        "code": "126组",
        "name": "第126组",
        "score": 578,
        "tieBreaker": "语数221/外语103"
      }
    ],
    "groups2025": [
      {
        "code": "131组",
        "name": "第131组",
        "score": 606,
        "tieBreaker": "语数248/外语100"
      },
      {
        "code": "128组",
        "name": "第128组",
        "score": 605,
        "tieBreaker": "语数228/外语119"
      },
      {
        "code": "125组",
        "name": "第125组",
        "score": 599,
        "tieBreaker": "语数220/外语132"
      },
      {
        "code": "133组",
        "name": "第133组",
        "score": 599,
        "tieBreaker": "语数241/外语117"
      },
      {
        "code": "129组",
        "name": "第129组",
        "score": 594,
        "tieBreaker": "语数224/外语109"
      },
      {
        "code": "132组",
        "name": "第132组",
        "score": 588,
        "tieBreaker": "语数226/外语123"
      }
    ],
    "coop2026": [
      {
        "code": "235组",
        "name": "第235组(中外合作办学或国际项目)",
        "score": 596
      },
      {
        "code": "234组",
        "name": "第234组(中外合作办学或国际项目)",
        "score": 590
      },
      {
        "code": "233组",
        "name": "第233组(中外合作办学或国际项目)",
        "score": 580
      },
      {
        "code": "237组",
        "name": "第237组(中外合作办学或国际项目)",
        "score": 562
      },
      {
        "code": "236组",
        "name": "第236组(中外合作办学或国际项目)",
        "score": 561
      },
      {
        "code": "227组",
        "name": "第227组(中外合作办学或国际项目)",
        "score": 544
      }
    ],
    "coop2025": [
      {
        "code": "227组",
        "name": "第227组(中外合作办学或国际项目)",
        "score": 585
      },
      {
        "code": "230组",
        "name": "第230组(中外合作办学或国际项目)",
        "score": 562
      }
    ]
  },
  "西南石油大学": {
    "universityKey": "西南石油大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 582,
        "tieBreaker": "语数216/外语134"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 559,
        "tieBreaker": "语数214/外语115"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 578,
        "tieBreaker": "语数232/外语120"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 554,
        "tieBreaker": "语数220/外语113"
      }
    ]
  },
  "西南财经大学": {
    "universityKey": "西南财经大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 615,
        "tieBreaker": "语数235/外语130"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 607,
        "tieBreaker": "语数233/外语127"
      }
    ],
    "groups2025": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 611,
        "tieBreaker": "语数231/外语125"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 605,
        "tieBreaker": "语数243/外语122"
      }
    ],
    "coop2026": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 553
      }
    ],
    "coop2025": [
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 546
      }
    ]
  },
  "西安交通大学": {
    "universityKey": "西安交通大学",
    "groups2026": [
      {
        "code": "107组",
        "name": "第107组",
        "score": 656,
        "tieBreaker": "语数237/外语137"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 645,
        "tieBreaker": "语数242/外语130"
      },
      {
        "code": "110组",
        "name": "第110组(西安交通大学医学部)",
        "score": 633,
        "tieBreaker": "语数248/外语125"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 649,
        "tieBreaker": "语数238/外语139"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 638,
        "tieBreaker": "语数243/外语134"
      },
      {
        "code": "107组",
        "name": "第107组(西安交通大学医学部)",
        "score": 632,
        "tieBreaker": "语数243/外语133"
      }
    ],
    "coop2026": [
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 640
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 625
      },
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 611
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 601
      }
    ],
    "coop2025": [
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 632
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 600
      }
    ]
  },
  "西安电子科技大学": {
    "universityKey": "西安电子科技大学",
    "groups2026": [
      {
        "code": "103组",
        "name": "第103组",
        "score": 645,
        "tieBreaker": "语数254/外语123"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 637,
        "tieBreaker": "语数251/外语124"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 626,
        "tieBreaker": "语数217/外语145"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 632,
        "tieBreaker": "语数228/外语128"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 622,
        "tieBreaker": "语数230/外语141"
      }
    ],
    "coop2026": [
      {
        "code": "206组",
        "name": "第206组(中外合作办学或国际项目)",
        "score": 614
      },
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 605
      }
    ],
    "coop2025": [
      {
        "code": "205组",
        "name": "第205组(中外合作办学或国际项目)",
        "score": 606
      },
      {
        "code": "203组",
        "name": "第203组(中外合作办学或国际项目)",
        "score": 596
      }
    ]
  },
  "西藏大学": {
    "universityKey": "西藏大学",
    "groups2026": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 534,
        "tieBreaker": "语数208/外语92"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 530,
        "tieBreaker": "语数186/外语107"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 524,
        "tieBreaker": "语数206/外语68"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 523,
        "tieBreaker": "语数182/外语127"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 515,
        "tieBreaker": "语数202/外语57"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 535,
        "tieBreaker": "语数208/外语85"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 534,
        "tieBreaker": "语数209/外语123"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 522,
        "tieBreaker": "语数198/外语123"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 520,
        "tieBreaker": "语数214/外语118",
        "remark": "数学成绩不低于90分"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 514,
        "tieBreaker": "语数194/外语114"
      }
    ]
  },
  "贵州大学": {
    "universityKey": "贵州大学",
    "groups2026": [
      {
        "code": "117组",
        "name": "第117组",
        "score": 610,
        "tieBreaker": "语数231/外语120"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 606,
        "tieBreaker": "语数226/外语124"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 591,
        "tieBreaker": "语数215/外语131"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 586,
        "tieBreaker": "语数210/外语124"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 582,
        "tieBreaker": "语数207/外语127"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 581,
        "tieBreaker": "语数217/外语127"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 565,
        "tieBreaker": "语数214/外语115"
      }
    ],
    "groups2025": [
      {
        "code": "118组",
        "name": "第118组",
        "score": 606,
        "tieBreaker": "语数223/外语124"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 600,
        "tieBreaker": "语数227/外语128"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 586,
        "tieBreaker": "语数214/外语134"
      },
      {
        "code": "116组",
        "name": "第116组",
        "score": 573,
        "tieBreaker": "语数213/外语130"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 569,
        "tieBreaker": "语数209/外语119"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 552,
        "tieBreaker": "语数232/外语125"
      }
    ],
    "coop2026": [
      {
        "code": "219组",
        "name": "第219组(中外合作办学或国际项目)",
        "score": 576,
        "remark": "外语成绩不低于75分"
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 562,
        "remark": "外语成绩不低于75分"
      },
      {
        "code": "220组",
        "name": "第220组(中外合作办学或国际项目)",
        "score": 547,
        "remark": "外语成绩不低于75分"
      },
      {
        "code": "221组",
        "name": "第221组(中外合作办学或国际项目)",
        "score": 537,
        "remark": "外语成绩不低于75分"
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 523,
        "remark": "外语成绩不低于75分"
      }
    ],
    "coop2025": [
      {
        "code": "219组",
        "name": "第219组(中外合作办学或国际项目)",
        "score": 567,
        "remark": "外语成绩不低于75分"
      },
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 557,
        "remark": "外语成绩不低于75分"
      },
      {
        "code": "220组",
        "name": "第220组(中外合作办学或国际项目)",
        "score": 539,
        "remark": "外语成绩不低于75分"
      },
      {
        "code": "221组",
        "name": "第221组(中外合作办学或国际项目)",
        "score": 530,
        "remark": "外语成绩不低于75分"
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 509,
        "remark": "外语成绩不低于75分"
      }
    ]
  },
  "辽宁大学": {
    "universityKey": "辽宁大学",
    "groups2026": [
      {
        "code": "123组",
        "name": "第123组",
        "score": 605,
        "tieBreaker": "语数228/外语124"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 587,
        "tieBreaker": "语数225/外语103"
      },
      {
        "code": "124组",
        "name": "第124组",
        "score": 579,
        "tieBreaker": "语数212/外语126"
      },
      {
        "code": "122组",
        "name": "第122组",
        "score": 564,
        "tieBreaker": "语数190/外语134"
      }
    ],
    "groups2025": [
      {
        "code": "118组",
        "name": "第118组",
        "score": 599,
        "tieBreaker": "语数224/外语118"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 584,
        "tieBreaker": "语数230/外语121"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 569,
        "tieBreaker": "语数222/外语114"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 552,
        "tieBreaker": "语数202/外语129"
      }
    ],
    "coop2026": [
      {
        "code": "217组",
        "name": "第217组(中外合作办学或国际项目)",
        "score": 562
      },
      {
        "code": "219组",
        "name": "第219组(中外合作办学或国际项目)",
        "score": 548
      },
      {
        "code": "220组",
        "name": "第220组(中外合作办学或国际项目)",
        "score": 546
      },
      {
        "code": "221组",
        "name": "第221组(中外合作办学或国际项目)",
        "score": 545
      },
      {
        "code": "218组",
        "name": "第218组(中外合作办学或国际项目)",
        "score": 540
      }
    ],
    "coop2025": [
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 567,
        "remark": "外语成绩不低于105分"
      },
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 564,
        "remark": "外语成绩不低于105分"
      },
      {
        "code": "215组",
        "name": "第215组(中外合作办学或国际项目)",
        "score": 563,
        "remark": "外语成绩不低于105分"
      },
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 549,
        "remark": "外语成绩不低于105分"
      },
      {
        "code": "216组",
        "name": "第216组(中外合作办学或国际项目)",
        "score": 533,
        "remark": "外语成绩不低于105分"
      }
    ]
  },
  "郑州大学": {
    "universityKey": "郑州大学",
    "groups2026": [
      {
        "code": "116组",
        "name": "第116组",
        "score": 614,
        "tieBreaker": "语数223/外语131"
      },
      {
        "code": "119组",
        "name": "第119组",
        "score": 605,
        "tieBreaker": "语数228/外语105"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 602,
        "tieBreaker": "语数227/外语131"
      },
      {
        "code": "117组",
        "name": "第117组",
        "score": 601,
        "tieBreaker": "语数209/外语121"
      },
      {
        "code": "115组",
        "name": "第115组",
        "score": 599,
        "tieBreaker": "语数227/外语130"
      },
      {
        "code": "114组",
        "name": "第114组",
        "score": 588,
        "tieBreaker": "语数235/外语119"
      },
      {
        "code": "113组",
        "name": "第113组",
        "score": 587,
        "tieBreaker": "语数210/外语121"
      },
      {
        "code": "118组",
        "name": "第118组",
        "score": 577,
        "tieBreaker": "语数216/外语123"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 567,
        "tieBreaker": "语数207/外语126"
      }
    ],
    "groups2025": [
      {
        "code": "121组",
        "name": "第121组",
        "score": 588,
        "tieBreaker": "语数220/外语118"
      },
      {
        "code": "120组",
        "name": "第120组",
        "score": 578,
        "tieBreaker": "语数210/外语127"
      }
    ]
  },
  "重庆大学": {
    "universityKey": "重庆大学",
    "groups2026": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 647,
        "tieBreaker": "语数245/外语136"
      },
      {
        "code": "110组",
        "name": "第110组",
        "score": 643,
        "tieBreaker": "语数227/外语143"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 633,
        "tieBreaker": "语数233/外语142"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 625,
        "tieBreaker": "语数239/外语134"
      }
    ],
    "groups2025": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 638,
        "tieBreaker": "语数238/外语134"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 629,
        "tieBreaker": "语数240/外语127"
      },
      {
        "code": "112组",
        "name": "第112组",
        "score": 622,
        "tieBreaker": "语数231/外语120"
      }
    ],
    "coop2026": [
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 616
      },
      {
        "code": "214组",
        "name": "第214组(中外合作办学或国际项目)",
        "score": 589
      },
      {
        "code": "215组",
        "name": "第215组(中外合作办学或国际项目)",
        "score": 578
      }
    ],
    "coop2025": [
      {
        "code": "213组",
        "name": "第213组(中外合作办学或国际项目)",
        "score": 612
      }
    ]
  },
  "长安大学": {
    "universityKey": "长安大学",
    "groups2026": [
      {
        "code": "110组",
        "name": "第110组",
        "score": 613,
        "tieBreaker": "语数233/外语132"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 609,
        "tieBreaker": "语数227/外语121"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 606,
        "tieBreaker": "语数228/外语130"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 603,
        "tieBreaker": "语数210/外语137"
      },
      {
        "code": "109组",
        "name": "第109组",
        "score": 590,
        "tieBreaker": "语数236/外语106"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 585,
        "tieBreaker": "语数201/外语136"
      }
    ],
    "groups2025": [
      {
        "code": "106组",
        "name": "第106组",
        "score": 590,
        "tieBreaker": "语数222/外语125"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 577,
        "tieBreaker": "语数217/外语122"
      }
    ],
    "coop2026": [
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 585
      },
      {
        "code": "212组",
        "name": "第212组(中外合作办学或国际项目)",
        "score": 559
      }
    ],
    "coop2025": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 579
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 558
      }
    ]
  },
  "长沙理工大学": {
    "universityKey": "长沙理工大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 607,
        "tieBreaker": "语数216/外语132"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 571,
        "tieBreaker": "语数211/外语121"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 556,
        "tieBreaker": "语数210/外语95"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 547,
        "tieBreaker": "语数197/外语109"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 600,
        "tieBreaker": "语数210/外语129"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 561,
        "tieBreaker": "语数222/外语107"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 544,
        "tieBreaker": "语数206/外语118"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 542,
        "tieBreaker": "语数201/外语126"
      }
    ],
    "coop2026": [
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 590
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 557
      },
      {
        "code": "211组",
        "name": "第211组(中外合作办学或国际项目)",
        "score": 521
      },
      {
        "code": "210组",
        "name": "第210组(中外合作办学或国际项目)",
        "score": 485
      },
      {
        "code": "204组",
        "name": "第204组(中外合作办学或国际项目)",
        "score": 434
      }
    ],
    "coop2025": [
      {
        "code": "207组",
        "name": "第207组(中外合作办学或国际项目)",
        "score": 582
      },
      {
        "code": "208组",
        "name": "第208组(中外合作办学或国际项目)",
        "score": 549
      },
      {
        "code": "209组",
        "name": "第209组(中外合作办学或国际项目)",
        "score": 493
      }
    ]
  },
  "陕西师范大学": {
    "universityKey": "陕西师范大学",
    "groups2026": [],
    "groups2025": [],
    "coop2026": [
      {
        "code": "229组",
        "name": "第229组(中外合作办学或国际项目)",
        "score": 573
      },
      {
        "code": "228组",
        "name": "第228组(中外合作办学或国际项目)",
        "score": 564
      }
    ]
  },
  "青海大学": {
    "universityKey": "青海大学",
    "groups2026": [
      {
        "code": "105组",
        "name": "第105组",
        "score": 564,
        "tieBreaker": "语数237/外语95"
      },
      {
        "code": "104组",
        "name": "第104组",
        "score": 549,
        "tieBreaker": "语数213/外语84"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 543,
        "tieBreaker": "语数200/外语108"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 541,
        "tieBreaker": "语数212/外语84"
      },
      {
        "code": "108组",
        "name": "第108组",
        "score": 533,
        "tieBreaker": "语数196/外语120"
      },
      {
        "code": "107组",
        "name": "第107组",
        "score": 524,
        "tieBreaker": "语数213/外语84"
      }
    ],
    "groups2025": [
      {
        "code": "104组",
        "name": "第104组",
        "score": 558,
        "tieBreaker": "语数211/外语109"
      },
      {
        "code": "102组",
        "name": "第102组",
        "score": 557,
        "tieBreaker": "语数203/外语132"
      },
      {
        "code": "103组",
        "name": "第103组",
        "score": 551,
        "tieBreaker": "语数214/外语107"
      },
      {
        "code": "105组",
        "name": "第105组",
        "score": 535,
        "tieBreaker": "语数207/外语107"
      },
      {
        "code": "106组",
        "name": "第106组",
        "score": 524,
        "tieBreaker": "语数216/外语76"
      }
    ]
  },
  "首都师范大学": {
    "universityKey": "首都师范大学",
    "groups2026": [
      {
        "code": "112组",
        "name": "第112组",
        "score": 608,
        "tieBreaker": "语数209/外语129"
      },
      {
        "code": "111组",
        "name": "第111组",
        "score": 606,
        "tieBreaker": "语数237/外语123"
      }
    ],
    "groups2025": [
      {
        "code": "109组",
        "name": "第109组",
        "score": 600,
        "tieBreaker": "语数217/外语124"
      }
    ]
  }
};
