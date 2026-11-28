// Each company's website, and its rough share of world output at each stage.
// Researched and checked against live sources on 26 November 2026.
//
// A share is a number, a [low, high] range, or null where nothing credible is published.
// `kind` says where it came from: 'reported' (published by the company, an analyst or
// trade press), 'derived' (arithmetic on published figures) or 'estimate'.
// `basis` completes the phrase "share of ...". A row's own `of` overrides it.
// `caveat` is shown on the stage: what makes these particular figures rough.

/** One home page per company, used where it is named outside a stage. */
export const URLS = {
  "hoshine": "https://www.hoshinesilicon.com/",
  "easthope": "https://www.easthope.cn/",
  "ferroglobe": "https://www.ferroglobe.com/",
  "elkem": "https://www.elkem.com/",
  "sibelco": "https://www.sibelco.com/",
  "quartzcorp": "https://www.thequartzcorp.com/",
  "zeiss": "https://www.zeiss.com/semiconductor-manufacturing-technology/home.html",
  "trumpf": "https://www.trumpf.com/en_INT/",
  "synopsys": "https://www.synopsys.com/",
  "cadence": "https://www.cadence.com/",
  "siemens": "https://eda.sw.siemens.com/",
  "arm": "https://www.arm.com/",
  "wacker": "https://www.wacker.com/",
  "hemlock": "https://www.hscpoly.com/",
  "tokuyama": "https://www.tokuyama.co.jp/eng/",
  "hpsc": "https://www.sumcosi.com/english/corporate/offices/",
  "oci": "https://www.oci.co.kr/en",
  "asml": "https://www.asml.com/",
  "amat": "https://www.appliedmaterials.com/",
  "lam": "https://www.lamresearch.com/",
  "tel": "https://www.tel.com/",
  "kla": "https://www.kla.com/",
  "nvidia": "https://www.nvidia.com/",
  "broadcom": "https://www.broadcom.com/",
  "amd": "https://www.amd.com/",
  "alphabet": "https://abc.xyz/",
  "amazon": "https://www.aboutamazon.com/",
  "shinetsu": "https://www.shinetsu.co.jp/en/",
  "sumco": "https://www.sumcosi.com/english/",
  "globalwafers": "https://www.sas-globalwafers.com/",
  "siltronic": "https://www.siltronic.com/",
  "sksiltron": "https://www.sksiltron.com/en/main/main.do",
  "skspecialty": "https://www.skspecialty.com/",
  "peric": "https://www.pericsg.com/",
  "kantodenka": "https://www.kantodenka.co.jp/english/",
  "centralglass": "https://www.cgc-jp.com/",
  "foosung": "https://www.foosung.com/",
  "ajinomoto": "https://www.ajinomoto.com/",
  "nittobo": "https://www.nittobo.co.jp/eng/",
  "mgc": "https://www.mgc.co.jp/eng/",
  "resonac": "https://www.resonac.com/",
  "mitsuikinzoku": "https://www.mitsui-kinzoku.com/en/",
  "skhynix": "https://www.skhynix.com/",
  "samsung": "https://semiconductor.samsung.com/",
  "micron": "https://www.micron.com/",
  "tsmc": "https://www.tsmc.com/",
  "intel": "https://www.intel.com/",
  "smic": "https://www.smics.com/en/",
  "rapidus": "https://www.rapidus.inc/en/",
  "ibiden": "https://www.ibiden.com/",
  "unimicron": "https://www.unimicron.com/en/index.html",
  "shinko": "https://www.shinko.co.jp/english/",
  "ats": "https://ats.net/",
  "nanya": "https://www.nanyapcb.com.tw/nypcb/english/index.aspx",
  "ase": "https://www.aseglobal.com/",
  "amkor": "https://amkor.com/",
  "foxconn": "https://www.foxconn.com/en-us",
  "wistron": "https://www.wistron.com/en",
  "quanta": "https://www.quantatw.com/",
  "wiwynn": "https://www.wiwynn.com/",
  "inventec": "https://www.inventec.com/en",
  "microsoft": "https://www.microsoft.com/",
  "meta": "https://www.meta.com/about/",
  "oracle": "https://www.oracle.com/",
  "marvell": "https://www.marvell.com/",
  "cerebras": "https://www.cerebras.ai/",
  "groq": "https://groq.com/",
  "etched": "https://www.etched.com/",
  "cxmt": "https://www.cxmt.com/en/"
};

export const SHARES = {
  "rough": {
    "basis": "world silicon metal output",
    "year": "2025",
    "caveat": "Mixes production, shipments and capacity, so treat the order as firmer than the numbers.",
    "rows": {
      "hoshine": {
        "url": "https://www.hoshinesilicon.com/",
        "share": 32,
        "kind": "derived",
        "source": "Hoshine’s reply to the Shanghai Stock Exchange; USGS",
        "sourceUrl": "https://m.10jqka.com.cn/sn/20260703/58778569.shtml",
        "note": "1.45 million tonnes produced, against a USGS world estimate of 4.6 million."
      },
      "easthope": {
        "url": "https://www.easthope.cn/",
        "share": [
          7,
          15
        ],
        "kind": "estimate",
        "source": "Huaon industry report; USGS",
        "sourceUrl": "https://www.huaon.com/channel/trend/1158236.html",
        "note": "No output figure is published. The range comes from its reported share of China’s market."
      },
      "ferroglobe": {
        "url": "https://www.ferroglobe.com/",
        "share": 3,
        "kind": "derived",
        "source": "Ferroglobe full-year 2025 results; USGS",
        "sourceUrl": "https://ferroglobe.gcs-web.com/node/13216",
        "note": "147,000 tonnes shipped, against a world estimate of 4.6 million. Shipments, not production."
      },
      "elkem": {
        "url": "https://www.elkem.com/",
        "share": [
          2,
          4
        ],
        "kind": "estimate",
        "source": "Elkem plant pages; USGS",
        "sourceUrl": "https://www.elkem.com/about-elkem/worldwide-presence/norway/",
        "note": "About 170,000 tonnes of Norwegian capacity if run full. Leaves out its plant in China."
      }
    }
  },
  "quartz": {
    "basis": "world high-purity quartz supply",
    "year": "",
    "caveat": "Nobody credible publishes how the 80% splits between the two.",
    "combined": {
      "share": 80,
      "label": "Both mines together",
      "source": "BloombergNEF, via Wikipedia"
    },
    "rows": {
      "sibelco": {
        "url": "https://www.sibelco.com/",
        "share": null,
        "source": "CRU",
        "sourceUrl": "https://www.crugroup.com/en/communities/thought-leadership/2025/how-has-hpq-demand-and-supply-emerged-as-a-hot-topic/",
        "note": "The two Spruce Pine mines supply about 80% together. CRU puts Sibelco, The Quartz Corp and China’s Pacific Quartz at about 85% of 2023 shipments."
      },
      "quartzcorp": {
        "url": "https://www.thequartzcorp.com/",
        "share": null,
        "note": "The two Spruce Pine mines supply about 80% together; its own part is not published."
      }
    }
  },
  "optics": {
    "basis": "its own part of the EUV machine",
    "year": "",
    "rows": {
      "zeiss": {
        "url": "https://www.zeiss.com/semiconductor-manufacturing-technology/home.html",
        "share": 100,
        "of": "EUV mirrors and optics",
        "kind": "reported",
        "source": "ASML annual report, via Tom’s Hardware",
        "sourceUrl": "https://www.tomshardware.com/tech-industry/zeiss-expands-german-site-that-caps-asmls-euv-scanner-output",
        "note": "ASML’s filings call it the single supplier."
      },
      "trumpf": {
        "url": "https://www.trumpf.com/en_INT/",
        "share": 100,
        "of": "lasers for EUV light sources",
        "kind": "reported",
        "source": "Laser Focus World",
        "sourceUrl": "https://www.laserfocusworld.com/blogs/article/14039015/how-does-the-laser-technology-in-euv-lithography-work",
        "note": "Described in the trade press as the sole supplier."
      }
    }
  },
  "eda": {
    "basis": "world chip-design software revenue",
    "year": "2024",
    "rows": {
      "synopsys": {
        "url": "https://www.synopsys.com/",
        "share": 31,
        "kind": "reported",
        "source": "TrendForce",
        "sourceUrl": "https://www.trendforce.com/news/2025/06/02/news-china-revenue-at-risk-as-u-s-curbs-slam-eda-giants-impact-on-synopsys-cadence-and-more/",
        "note": "Before it bought Ansys in July 2025."
      },
      "cadence": {
        "url": "https://www.cadence.com/",
        "share": 30,
        "kind": "reported",
        "source": "TrendForce",
        "sourceUrl": "https://www.trendforce.com/news/2025/06/02/news-china-revenue-at-risk-as-u-s-curbs-slam-eda-giants-impact-on-synopsys-cadence-and-more/"
      },
      "siemens": {
        "url": "https://eda.sw.siemens.com/",
        "share": 13,
        "kind": "reported",
        "source": "TrendForce",
        "sourceUrl": "https://www.trendforce.com/news/2025/06/02/news-china-revenue-at-risk-as-u-s-curbs-slam-eda-giants-impact-on-synopsys-cadence-and-more/"
      },
      "arm": {
        "url": "https://www.arm.com/",
        "share": 44,
        "of": "licensed chip-design revenue, 2024",
        "kind": "reported",
        "source": "IPnest, via SemiWiki",
        "sourceUrl": "https://semiwiki.com/ip/354823-design-ip-market-increased-by-all-time-high-20-in-2024"
      }
    }
  },
  "poly": {
    "basis": "world chip-grade polysilicon supply",
    "year": "2025",
    "caveat": "Wacker’s and Tokuyama’s figures are the companies’ own claims.",
    "rows": {
      "wacker": {
        "url": "https://www.wacker.com/",
        "share": 50,
        "kind": "reported",
        "source": "Wacker press release, July 2025",
        "sourceUrl": "https://www.wacker.com/cms/en-at/press-and-media/press/press-releases/2025/press-releases-detail-2025-257922.html",
        "note": "Its own claim: every second computer chip is made from its polysilicon."
      },
      "hemlock": {
        "url": "https://www.hscpoly.com/",
        "share": 25,
        "kind": "derived",
        "source": "Semiconductor Industry Association filing, August 2025",
        "sourceUrl": "https://www.semiconductors.org/wp-content/uploads/2025/08/Semiconductor-Industry-Association-SIA-Comments-Polysilicon-Section-232-Investigation.pdf",
        "note": "The association puts Wacker and Hemlock at about three-quarters together; this is what is left after Wacker’s half."
      },
      "tokuyama": {
        "url": "https://www.tokuyama.co.jp/eng/",
        "share": 20,
        "kind": "reported",
        "source": "Tokuyama Report 2025",
        "sourceUrl": "https://www.tokuyama.co.jp/eng/ir/pdf/AR2025-e-01.pdf",
        "note": "Its own estimate."
      },
      "hpsc": {
        "url": "https://www.sumcosi.com/english/corporate/offices/",
        "share": null,
        "note": "It supplies its owner, SUMCO, and has no website of its own; the link is SUMCO’s page listing it."
      },
      "oci": {
        "url": "https://www.oci.co.kr/en",
        "share": null,
        "note": "The industry association names it among the five main suppliers. Capacity at Gunsan is reported at about 4,700 tonnes a year."
      }
    }
  },
  "tools": {
    "basis": "world wafer-fab equipment revenue",
    "year": "2025",
    "rows": {
      "asml": {
        "url": "https://www.asml.com/",
        "share": [
          21,
          23
        ],
        "kind": "reported",
        "source": "The Information Network",
        "sourceUrl": "https://drrobertcastellano.substack.com/p/asml-extends-its-lead-as-the-worlds",
        "note": "It is also the only maker of EUV machines. The research firm gives 21.2% in one note and 23.0% in another.",
        "extra": "and 100% of EUV machines"
      },
      "amat": {
        "url": "https://www.appliedmaterials.com/",
        "share": 17.9,
        "kind": "reported",
        "source": "The Information Network, via 24/7 Wall St",
        "sourceUrl": "https://247wallst.com/investing/2026/10/11/applied-materials-faces-market-share-test-as-global-chip-equipment-spending-surges-23/",
        "note": "Down from 20.0% in 2024."
      },
      "lam": {
        "url": "https://www.lamresearch.com/",
        "share": 11.2,
        "kind": "reported",
        "source": "The Information Network, via 24/7 Wall St",
        "sourceUrl": "https://247wallst.com/investing/2026/10/11/applied-materials-faces-market-share-test-as-global-chip-equipment-spending-surges-23/"
      },
      "tel": {
        "url": "https://www.tel.com/",
        "share": [
          10,
          12
        ],
        "kind": "derived",
        "source": "Yole Group and The Information Network",
        "sourceUrl": "https://www.dqindia.com/semiconductors/wafer-fab-equipment-market-on-track-to-explode-12218455",
        "note": "Yole puts the top five at about 70%; this is what is left after the other four."
      },
      "kla": {
        "url": "https://www.kla.com/",
        "share": 8.2,
        "kind": "reported",
        "source": "The Information Network, via 24/7 Wall St",
        "sourceUrl": "https://247wallst.com/investing/2026/10/11/applied-materials-faces-market-share-test-as-global-chip-equipment-spending-surges-23/"
      }
    }
  },
  "design": {
    "basis": "AI computing power shipped",
    "year": "Q2 2026",
    "caveat": "Counts computing power, not revenue. Microsoft’s and Meta’s chips are not tracked.",
    "rows": {
      "nvidia": {
        "url": "https://www.nvidia.com/",
        "share": 63,
        "kind": "reported",
        "source": "Epoch AI",
        "sourceUrl": "https://epoch.ai/graphs/ai-chip-market-share-by-designer"
      },
      "broadcom": {
        "url": "https://www.broadcom.com/",
        "share": [
          55,
          60
        ],
        "of": "custom AI chips built for others, 2025",
        "kind": "reported",
        "source": "Benzinga",
        "sourceUrl": "https://www.benzinga.com/analyst-stock-ratings/25/06/45949332/broadcom-marvell-ride-the-30b-asic-wave-but-only-looks-ready-for-takeoff",
        "note": "A different measure from the other rows, and it overlaps Alphabet’s: Broadcom co-designs Google’s TPUs."
      },
      "amd": {
        "url": "https://www.amd.com/",
        "share": 4,
        "kind": "reported",
        "source": "Epoch AI",
        "sourceUrl": "https://epoch.ai/graphs/ai-chip-market-share-by-designer"
      },
      "alphabet": {
        "url": "https://cloud.google.com/tpu",
        "share": 25,
        "kind": "reported",
        "source": "Epoch AI",
        "sourceUrl": "https://epoch.ai/graphs/ai-chip-market-share-by-designer",
        "note": "TPUs, first used in Google’s own data centers and now bought by other AI companies too."
      },
      "amazon": {
        "url": "https://aws.amazon.com/ai/machine-learning/trainium/",
        "share": 5,
        "kind": "reported",
        "source": "Epoch AI",
        "sourceUrl": "https://epoch.ai/graphs/ai-chip-market-share-by-designer",
        "note": "Epoch rates this as its least certain estimate."
      }
    }
  },
  "wafers": {
    "basis": "world 300 mm wafer supply",
    "year": "2025",
    "caveat": "The three smaller figures were read from a search extract of the same report. Other sources put GlobalWafers third, at about 15%.",
    "rows": {
      "shinetsu": {
        "url": "https://www.shinetsu.co.jp/en/",
        "share": 32,
        "kind": "reported",
        "source": "Emergen Research",
        "sourceUrl": "https://emergenresearch.com/market-intelligence-series/global-silicon-wafer-market-300mm-supply-intelligence-epi-wafer-demand-chips-act-capacity-restructuring-2025-2034"
      },
      "sumco": {
        "url": "https://www.sumcosi.com/english/",
        "share": 26,
        "kind": "reported",
        "source": "Emergen Research",
        "sourceUrl": "https://emergenresearch.com/market-intelligence-series/global-silicon-wafer-market-300mm-supply-intelligence-epi-wafer-demand-chips-act-capacity-restructuring-2025-2034"
      },
      "globalwafers": {
        "url": "https://www.sas-globalwafers.com/",
        "share": 10,
        "kind": "reported",
        "source": "Emergen Research",
        "sourceUrl": "https://emergenresearch.com/market-intelligence-series/global-silicon-wafer-market-300mm-supply-intelligence-epi-wafer-demand-chips-act-capacity-restructuring-2025-2034",
        "note": "Other sources put it third, at about 15%."
      },
      "siltronic": {
        "url": "https://www.siltronic.com/",
        "share": 14,
        "kind": "reported",
        "source": "Emergen Research",
        "sourceUrl": "https://emergenresearch.com/market-intelligence-series/global-silicon-wafer-market-300mm-supply-intelligence-epi-wafer-demand-chips-act-capacity-restructuring-2025-2034"
      },
      "sksiltron": {
        "url": "https://www.sksiltron.com/en/main/main.do",
        "share": 12,
        "kind": "reported",
        "source": "Emergen Research",
        "sourceUrl": "https://emergenresearch.com/market-intelligence-series/global-silicon-wafer-market-300mm-supply-intelligence-epi-wafer-demand-chips-act-capacity-restructuring-2025-2034"
      }
    }
  },
  "gas": {
    "basis": "world WF6 capacity",
    "year": "before the 2026 squeeze",
    "caveat": "Mixes capacity and output from three sources. The two Japanese figures split the “quarter of world output” in the source notes by reported capacity.",
    "rows": {
      "skspecialty": {
        "url": "https://www.skspecialty.com/",
        "share": [
          15,
          25
        ],
        "kind": "reported",
        "source": "Fastmarkets",
        "sourceUrl": "https://www.fastmarkets.com/insights/ai-specialty-gas-tightness-drives-chinas-best-performing-a-share-in-h1/",
        "note": "Its owner calls it the largest producer, which sits oddly with Peric’s higher range."
      },
      "peric": {
        "url": "https://www.pericsg.com/",
        "share": [
          25,
          30
        ],
        "kind": "reported",
        "source": "Broker reports, via ChemNet",
        "sourceUrl": "https://news.chemnet.com/news-5419.html",
        "note": "Capacity of 2,000 tonnes a year, with 1,000 more due in 2027."
      },
      "kantodenka": {
        "url": "https://www.kantodenka.co.jp/english/",
        "share": [
          14,
          17
        ],
        "kind": "derived",
        "source": "Korea Times, split by capacity estimates",
        "sourceUrl": "https://www.koreatimes.co.kr/business/companies/20260822/sangdong-mine-eyes-role-in-securing-tungsten-for-chip-industry"
      },
      "centralglass": {
        "url": "https://www.cgc-jp.com/",
        "share": [
          8,
          11
        ],
        "kind": "derived",
        "source": "Korea Times, split by capacity estimates",
        "sourceUrl": "https://www.koreatimes.co.kr/business/companies/20260822/sangdong-mine-eyes-role-in-securing-tungsten-for-chip-industry"
      },
      "foosung": {
        "url": "https://www.foosung.com/",
        "share": 10,
        "kind": "estimate",
        "source": "Eastmoney compilation",
        "sourceUrl": "https://caifuhao.eastmoney.com/news/20260611220046037706710",
        "note": "The weakest figure here: about 900 tonnes a year of capacity, from a compilation that cites no sources."
      }
    }
  },
  "submat": {
    "basis": "its own material",
    "year": "",
    "caveat": "Each makes a different material, so these bars are not shares of the same thing.",
    "rows": {
      "ajinomoto": {
        "url": "https://www.ajinomoto.com/",
        "share": 95,
        "of": "ABF film",
        "kind": "reported",
        "source": "Tom’s Hardware",
        "sourceUrl": "https://www.tomshardware.com/tech-industry/semiconductors/the-state-of-abf-substrates-in-data-center-silicon-in-2026-solving-the-supply-crunch-and-material-wall-beneath-every-ai-accelerator",
        "note": "Reported as 95% or more. Made by its subsidiary Ajinomoto Fine-Techno."
      },
      "nittobo": {
        "url": "https://www.nittobo.co.jp/eng/",
        "share": 90,
        "of": "low-expansion glass cloth",
        "kind": "reported",
        "source": "Tom’s Hardware; TrendForce",
        "sourceUrl": "https://www.trendforce.com/news/2026/02/04/news-nittobo-reportedly-plans-2028-next-gen-t-glass-customers-may-include-nvidia-apple-and-others/"
      },
      "mgc": {
        "url": "https://www.mgc.co.jp/eng/",
        "share": null,
        "of": "BT laminate",
        "source": "Mitsubishi Gas Chemical",
        "sourceUrl": "https://www.mgc.co.jp/eng/rd/technology/bt.html",
        "note": "It says it is number one in the world and gives no percentage. Outside figures of 50% and 90% conflict."
      },
      "resonac": {
        "url": "https://www.resonac.com/",
        "share": null,
        "of": "core laminate"
      },
      "mitsuikinzoku": {
        "url": "https://www.mitsui-kinzoku.com/en/",
        "share": 95,
        "of": "ultra-thin copper foil",
        "kind": "reported",
        "source": "Mitsui Kinzoku",
        "sourceUrl": "https://em.mitsui-kinzoku.com/en/copper-foil/products/microthin-copper-foil/",
        "note": "Its own claim: over 95%."
      }
    }
  },
  "hbm": {
    "basis": "world HBM revenue",
    "year": "Q2 2026",
    "rows": {
      "skhynix": {
        "url": "https://www.skhynix.com/",
        "share": 50,
        "kind": "reported",
        "source": "Counterpoint Research",
        "sourceUrl": "https://counterpointresearch.com/ko/insights/global-hbm-market-share-q2-2026",
        "note": "Down from 64% a year earlier."
      },
      "samsung": {
        "url": "https://semiconductor.samsung.com/",
        "share": 33,
        "kind": "reported",
        "source": "Counterpoint Research",
        "sourceUrl": "https://counterpointresearch.com/ko/insights/global-hbm-market-share-q2-2026",
        "note": "Up from 21% a quarter earlier."
      },
      "micron": {
        "url": "https://www.micron.com/",
        "share": 18,
        "kind": "reported",
        "source": "Counterpoint Research",
        "sourceUrl": "https://counterpointresearch.com/ko/insights/global-hbm-market-share-q2-2026"
      }
    }
  },
  "foundry": {
    "basis": "contract chipmaking revenue, all nodes",
    "year": "Q2 2026",
    "caveat": "Covers every kind of chip. TSMC’s share of leading-edge output alone is higher.",
    "rows": {
      "tsmc": {
        "url": "https://www.tsmc.com/",
        "share": 72.5,
        "kind": "reported",
        "source": "TrendForce",
        "sourceUrl": "https://www.trendforce.com/presscenter/news/20260909-13225.html",
        "note": "69.9% for 2025 as a whole."
      },
      "samsung": {
        "url": "https://semiconductor.samsung.com/foundry/",
        "share": 5.9,
        "kind": "reported",
        "source": "TrendForce",
        "sourceUrl": "https://www.trendforce.com/presscenter/news/20260909-13225.html"
      },
      "intel": {
        "url": "https://www.intel.com/content/www/us/en/foundry/overview.html",
        "share": null,
        "note": "Not in the ranking: almost all its output is for its own chips."
      },
      "smic": {
        "url": "https://www.smics.com/en/",
        "share": 5.4,
        "kind": "reported",
        "source": "TrendForce",
        "sourceUrl": "https://www.trendforce.com/presscenter/news/20260909-13225.html"
      },
      "rapidus": {
        "url": "https://www.rapidus.inc/en/",
        "share": null,
        "note": "Not yet in production."
      }
    }
  },
  "substrate": {
    "basis": "high-end ABF substrate supply",
    "year": "",
    "caveat": "All five come from one newsletter that cites no source. Counting every ABF substrate, Unimicron leads at about 22%; Goldman Sachs had Ibiden above 50% of AI-server boards in 2025.",
    "rows": {
      "ibiden": {
        "url": "https://www.ibiden.com/",
        "share": 35,
        "kind": "estimate",
        "source": "Data Gravity newsletter",
        "sourceUrl": "https://www.datagravity.dev/p/the-abf-substrate-bottleneck"
      },
      "unimicron": {
        "url": "https://www.unimicron.com/en/index.html",
        "share": 14,
        "kind": "estimate",
        "source": "Data Gravity newsletter",
        "sourceUrl": "https://www.datagravity.dev/p/the-abf-substrate-bottleneck"
      },
      "shinko": {
        "url": "https://www.shinko.co.jp/english/",
        "share": 18,
        "kind": "estimate",
        "source": "Data Gravity newsletter",
        "sourceUrl": "https://www.datagravity.dev/p/the-abf-substrate-bottleneck"
      },
      "ats": {
        "url": "https://ats.net/",
        "share": 10,
        "kind": "estimate",
        "source": "Data Gravity newsletter",
        "sourceUrl": "https://www.datagravity.dev/p/the-abf-substrate-bottleneck"
      },
      "nanya": {
        "url": "https://www.nanyapcb.com.tw/nypcb/english/index.aspx",
        "share": 5,
        "kind": "estimate",
        "source": "Data Gravity newsletter",
        "sourceUrl": "https://www.datagravity.dev/p/the-abf-substrate-bottleneck"
      }
    }
  },
  "packaging": {
    "basis": "CoWoS-class packaging capacity",
    "year": "end of 2026, projected",
    "caveat": "Worked out from press estimates of wafers a month.",
    "rows": {
      "tsmc": {
        "url": "https://www.tsmc.com/",
        "share": [
          67,
          74
        ],
        "kind": "derived",
        "source": "TrendForce, citing Economic Daily News",
        "sourceUrl": "https://www.trendforce.com/news/2026/06/15/news-tsmc-cowos-supply-demand-gap-reportedly-seen-narrowing-from-20-to-10-by-end-2026-as-capacity-expands",
        "note": "120,000 to 140,000 wafers a month, against 50,000 to 60,000 at contract packagers."
      },
      "ase": {
        "url": "https://www.aseglobal.com/",
        "share": [
          10,
          15
        ],
        "kind": "derived",
        "source": "TrendForce, citing Commercial Times",
        "sourceUrl": "https://www.trendforce.com/news/2025/12/08/news-tsmcs-cowos-l-s-reportedly-fully-booked-osat-partners-step-up-with-ases-cowop-in-focus",
        "note": "20,000 to 25,000 wafers a month, counting its SPIL unit."
      },
      "amkor": {
        "url": "https://amkor.com/",
        "share": null,
        "note": "Part of the contract packagers’ 50,000 to 60,000 wafers a month; not broken out."
      },
      "intel": {
        "url": "https://www.intel.com/content/www/us/en/foundry/overview.html",
        "share": null,
        "note": "Uses its own methods; no comparable figure is published."
      },
      "samsung": {
        "url": "https://semiconductor.samsung.com/",
        "share": null,
        "note": "Uses its own methods; no comparable figure is published."
      }
    }
  },
  "assembly": {
    "basis": "Nvidia AI rack shipments",
    "year": "2026, forecast",
    "caveat": "A January 2026 broker forecast, for Nvidia racks only. On the same count Dell is about 18%.",
    "rows": {
      "foxconn": {
        "url": "https://www.foxconn.com/en-us",
        "share": 39,
        "kind": "derived",
        "source": "CMB International, with TrendForce estimates",
        "sourceUrl": "https://www.cmbi.com.hk/upload/202601/20260102116952.pdf",
        "note": "Its chairman claims more than 40%."
      },
      "wistron": {
        "url": "https://www.wistron.com/en",
        "share": null,
        "note": "Not broken out in the forecast."
      },
      "quanta": {
        "url": "https://www.quantatw.com/",
        "share": 28,
        "kind": "derived",
        "source": "CMB International, with TrendForce estimates",
        "sourceUrl": "https://www.cmbi.com.hk/upload/202601/20260102116952.pdf"
      },
      "wiwynn": {
        "url": "https://www.wiwynn.com/",
        "share": 5,
        "kind": "derived",
        "source": "CMB International, with TrendForce estimates",
        "sourceUrl": "https://www.cmbi.com.hk/upload/202601/20260102116952.pdf"
      },
      "inventec": {
        "url": "https://www.inventec.com/en",
        "share": 1,
        "kind": "derived",
        "source": "CMB International, with TrendForce estimates",
        "sourceUrl": "https://www.cmbi.com.hk/upload/202601/20260102116952.pdf",
        "note": "Larger in servers for custom chips, which this count leaves out."
      }
    }
  },
  "buyers": {
    "basis": "these five companies’ combined capital spending",
    "year": "2026 guidance",
    "caveat": "A share of these five, about $820 billion together, not of the world.",
    "rows": {
      "amazon": {
        "url": "https://www.aboutamazon.com/",
        "share": 27,
        "kind": "derived",
        "source": "Associated Press, October 2026",
        "sourceUrl": "https://www.ksat.com/business/2026/10/29/amazons-3q-results-miss-analysts-estimates-but-posts-solid-sales-gains-in-cloud-computing-unit/",
        "note": "About $220 billion."
      },
      "microsoft": {
        "url": "https://www.microsoft.com/",
        "share": 21,
        "kind": "derived",
        "source": "Fortune, October 2026",
        "sourceUrl": "https://fortune.com/2026/10/28/microsofts-cloud-growth-accelerates-and-so-too-does-the-spending/",
        "note": "About $170 billion."
      },
      "alphabet": {
        "url": "https://abc.xyz/",
        "share": 24,
        "kind": "derived",
        "source": "Bloomberg, July 2026",
        "sourceUrl": "https://news.bloomberglaw.com/artificial-intelligence/alphabets-205-billion-spending-target-fuels-ai-cost-fears-2",
        "note": "$195 to $205 billion."
      },
      "meta": {
        "url": "https://www.meta.com/about/",
        "share": 17,
        "kind": "derived",
        "source": "Meta third-quarter 2026 results",
        "sourceUrl": "https://investor.atmeta.com/investor-news/press-release-details/2026/Meta-Reports-Third-Quarter-2026-Results/default.aspx",
        "note": "$135 to $145 billion."
      },
      "oracle": {
        "url": "https://www.oracle.com/",
        "share": 11,
        "kind": "derived",
        "source": "Reuters, June 2026",
        "sourceUrl": "https://www.thestar.com.my/tech/tech-news/2026/06/11/oracle-beats-fourth-quarter-revenue-estimates-amid-ai-spending-worries",
        "note": "$90 to $95 billion, for its fiscal year to May 2027."
      }
    }
  }
};

/** Companies named beside a stage without a ranked row. */
export const ALSO = {
  "microsoft": {
    "url": "https://www.microsoft.com/",
    "share": null,
    "note": "Its Maia chips are not tracked."
  },
  "meta": {
    "url": "https://www.meta.com/about/",
    "share": null,
    "note": "Its MTIA chips are not tracked."
  },
  "marvell": {
    "url": "https://www.marvell.com/",
    "share": null,
    "note": "As a builder of custom AI chips for others it had about 15% of that work in 2025 (Benzinga)."
  },
  "cerebras": {
    "url": "https://www.cerebras.ai/",
    "share": null,
    "note": "Not tracked."
  },
  "groq": {
    "url": "https://groq.com/",
    "share": null,
    "note": "Not tracked. Now mainly sells computing by the hour."
  },
  "etched": {
    "url": "https://www.etched.com/",
    "share": null,
    "note": "Not tracked. No volume shipments confirmed."
  },
  "cxmt": {
    "url": "https://www.cxmt.com/en/",
    "share": null,
    "note": "Volume production of HBM is not yet reported."
  }
};

/** "32%", "20–25%", or null. */
export function formatShare(share) {
  if (share == null) return null;
  if (Array.isArray(share)) return `${share[0]}\u2013${share[1]}%`;
  return `${share}%`;
}

/** A single number for drawing the bar. */
export function shareValue(share) {
  if (share == null) return 0;
  return Array.isArray(share) ? (share[0] + share[1]) / 2 : share;
}

export const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};
