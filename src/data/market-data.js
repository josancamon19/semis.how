// Market value, a stock-quote link and a map position for each company.
// This file is data only, checked against live sources on 26 and 27 November 2026.
// Market values were brought up to date on 15 December 2026; nothing else was.
//
// cap        market value in billions of US dollars, at the close on capDate: 14 December
//            2026 for every listed company, converted at that day's exchange rates where
//            the shares trade in another currency.
// quote      a page that shows the live price. Google Finance, except where it does not
//            carry the exchange (Oslo, the Taipei Exchange).
// valuation  private companies only: what a reported deal or funding round implies.
//            Arithmetic on a deal price, not an appraisal. `kind` marks the ones that
//            are something else: 'market' (a thinly traded share price), 'book' (what
//            the owner carries it at) or 'raised' (equity paid in, with no valuation).
// sales      private companies only: latest yearly sales, where no recent valuation
//            exists. `lead: 'sales'` shows it ahead of an old valuation.
//            Private figures were checked on 26 November 2026 and converted at that
//            day's ECB reference rates.
// place      where to pin the company on the globe: its main plant for this chain where
//            that is clear, otherwise its head office. `places` overrides it by stage.

export const MARKET_DATE = 'the close on 14 December 2026';
export const MARKET = {
  "hoshine": {
    "cap": 4.66,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/603260:SHA",
    "place": {
      "city": "Shanshan (Turpan, Xinjiang)",
      "cc": "CN",
      "lat": 42.99,
      "lon": 90.13,
      "kind": "plant"
    }
  },
  "easthope": {
    "sales": {
      "usdBn": 27.2,
      "what": "in 2025 revenue (181 billion yuan), as it reported to the list of China’s 500 largest private companies",
      "source": "https://finance.sina.com.cn/zt_d/subject-1790044885"
    },
    "place": {
      "city": "Shanghai",
      "cc": "CN",
      "lat": 31.23,
      "lon": 121.53,
      "kind": "head office"
    }
  },
  "ferroglobe": {
    "cap": 0.42,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/GSM:NASDAQ",
    "place": {
      "city": "London",
      "cc": "GB",
      "lat": 51.51,
      "lon": -0.15,
      "kind": "head office"
    }
  },
  "elkem": {
    "cap": 1.19,
    "capDate": "2026-12-14",
    "quote": "https://live.euronext.com/en/product/equities/NO0010816093-XOSL",
    "place": {
      "city": "Straumen (Sørfold)",
      "cc": "NO",
      "lat": 67.36,
      "lon": 15.59,
      "kind": "plant"
    }
  },
  "sibelco": {
    "valuation": {
      "usdBn": 1.5,
      "kind": "market",
      "date": "November 2026",
      "what": "at the €4,000 its thinly traded shares last fetched on Euronext’s Expert Market",
      "note": "Its own buyback in February 2024, at €6,850 a share, priced it at about $3.5 billion.",
      "sources": [
        "https://simplywall.st/stocks/be/materials/ebr-094426466/scr-sibelco-shares",
        "https://www.sibelco.com/en/news/sibelco-buys-back-18-93-of-its-own-shares"
      ]
    },
    "place": {
      "city": "Spruce Pine",
      "cc": "US",
      "lat": 35.91,
      "lon": -82.07,
      "kind": "mine"
    }
  },
  "quartzcorp": {
    "valuation": {
      "usdBn": 0.29,
      "kind": "book",
      "date": "June 2026",
      "what": "at book value: Imerys carries its half at €134 million",
      "source": "https://echanges.dila.gouv.fr/OPENDATA/AMF/ECO/2026/07/FCECO082823_20260730.pdf"
    },
    "sales": {
      "usdBn": 0.18,
      "what": "in 2025 revenue (€167 million), half the year before",
      "source": "https://www.webdisclosure.com/press-release/imerys-epa-nk-imeryspressreleasefy2025eng19feb2026vf-H2PfC0DDjjq"
    },
    "place": {
      "city": "Spruce Pine",
      "cc": "US",
      "lat": 35.91,
      "lon": -82.07,
      "kind": "mine"
    }
  },
  "zeiss": {
    "valuation": {
      "usdBn": 4.4,
      "date": "June 2017",
      "what": "implied by ASML paying €1.0 billion for 24.9%; an old figure, smaller than a year of its revenue today",
      "source": "https://www.asml.com/en/news/press-releases/2016/zeiss-and-asml-strengthen-partnership-for-next-generation-of-euv-lithography"
    },
    "sales": {
      "usdBn": 5.5,
      "what": "in revenue in the year to September 2025 (€5.06 billion)",
      "source": "https://www.zeiss.com/corporate/en/about-zeiss/present/newsroom/press-releases/2025/end-of-year.html"
    },
    "lead": "sales",
    "place": {
      "city": "Oberkochen",
      "cc": "DE",
      "lat": 48.76,
      "lon": 10.1,
      "kind": "plant"
    }
  },
  "trumpf": {
    "sales": {
      "usdBn": 4.8,
      "what": "in sales in the year to June 2026 (€4.34 billion)",
      "source": "https://www.trumpf.com/en_GB/newsroom/global-press-releases/press-release-detail-page/release/trumpf-leaves-crisis-behind-sales-just-above-previous-year-order-intake-rises-by-7-percent-leibinger-kammueller-slight-economic-turnaround-us-overtakes-germany-as-largest-single-market-10217/"
    },
    "place": {
      "city": "Ditzingen",
      "cc": "DE",
      "lat": 48.82,
      "lon": 9.07,
      "kind": "head office"
    }
  },
  "synopsys": {
    "cap": 86.41,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/SNPS:NASDAQ",
    "place": {
      "city": "Sunnyvale",
      "cc": "US",
      "lat": 37.4,
      "lon": -122.03,
      "kind": "head office"
    }
  },
  "cadence": {
    "cap": 83.89,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/CDNS:NASDAQ",
    "place": {
      "city": "San Jose",
      "cc": "US",
      "lat": 37.4,
      "lon": -121.92,
      "kind": "head office"
    }
  },
  "siemens": {
    "cap": 214.34,
    "capDate": "2026-12-14",
    "capNote": "That is Siemens AG, the listed parent. Siemens EDA is one division of it.",
    "quote": "https://www.google.com/finance/quote/SIE:ETR",
    "place": {
      "city": "Wilsonville (Oregon)",
      "cc": "US",
      "lat": 45.32,
      "lon": -122.76,
      "kind": "head office"
    }
  },
  "arm": {
    "cap": 162.53,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/ARM:NASDAQ",
    "place": {
      "city": "Cambridge",
      "cc": "GB",
      "lat": 52.18,
      "lon": 0.17,
      "kind": "head office"
    }
  },
  "wacker": {
    "cap": 4.05,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/WCH:ETR",
    "place": {
      "city": "Burghausen",
      "cc": "DE",
      "lat": 48.18,
      "lon": 12.85,
      "kind": "plant"
    }
  },
  "hemlock": {
    "valuation": {
      "usdBn": 0.62,
      "date": "September 2020",
      "what": "implied by Hemlock buying back DuPont’s 40.25% stake for $250 million; an old figure",
      "source": "https://s203.q4cdn.com/212458750/files/doc_news/2020/09/1/Update-on-Corning-s-Ownership-9-9-20.pdf"
    },
    "sales": {
      "usdBn": 1.46,
      "what": "in 2025 sales for the Corning division it leads, which also holds Corning’s solar businesses",
      "source": "https://www.sec.gov/Archives/edgar/data/24741/000002474126000124/glw-20251231.htm"
    },
    "lead": "sales",
    "place": {
      "city": "Hemlock (Michigan)",
      "cc": "US",
      "lat": 43.43,
      "lon": -84.16,
      "kind": "plant"
    }
  },
  "tokuyama": {
    "cap": 1.61,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/4043:TYO",
    "place": {
      "city": "Shunan",
      "cc": "JP",
      "lat": 34.06,
      "lon": 131.79,
      "kind": "plant"
    }
  },
  "hpsc": {
    "valuation": {
      "usdBn": 0.13,
      "kind": "book",
      "date": "March 2023",
      "what": "the net assets SUMCO took on (about ¥20 billion) when it bought the company for a nominal sum",
      "source": "https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100T41C.pdf"
    },
    "place": {
      "city": "Yokkaichi",
      "cc": "JP",
      "lat": 34.94,
      "lon": 136.66,
      "kind": "plant"
    }
  },
  "oci": {
    "cap": 0.37,
    "capDate": "2026-12-14",
    "capNote": "That is OCI Company Ltd, which holds the polysilicon business, not OCI Holdings.",
    "quote": "https://www.google.com/finance/quote/456040:KRX",
    "place": {
      "city": "Gunsan",
      "cc": "KR",
      "lat": 35.98,
      "lon": 126.66,
      "kind": "plant"
    }
  },
  "asml": {
    "cap": 497.52,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/ASML:AMS",
    "place": {
      "city": "Veldhoven",
      "cc": "NL",
      "lat": 51.4,
      "lon": 5.42,
      "kind": "campus"
    }
  },
  "amat": {
    "cap": 233.99,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/AMAT:NASDAQ",
    "place": {
      "city": "Santa Clara",
      "cc": "US",
      "lat": 37.38,
      "lon": -121.98,
      "kind": "head office"
    }
  },
  "lam": {
    "cap": 217.97,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/LRCX:NASDAQ",
    "place": {
      "city": "Fremont",
      "cc": "US",
      "lat": 37.49,
      "lon": -121.96,
      "kind": "head office"
    }
  },
  "tel": {
    "cap": 109.44,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/8035:TYO",
    "place": {
      "city": "Tokyo",
      "cc": "JP",
      "lat": 35.67,
      "lon": 139.74,
      "kind": "head office"
    }
  },
  "kla": {
    "cap": 176.29,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/KLAC:NASDAQ",
    "place": {
      "city": "Milpitas",
      "cc": "US",
      "lat": 37.42,
      "lon": -121.93,
      "kind": "head office"
    }
  },
  "nvidia": {
    "cap": 2974.67,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/NVDA:NASDAQ",
    "place": {
      "city": "Santa Clara",
      "cc": "US",
      "lat": 37.37,
      "lon": -121.97,
      "kind": "head office"
    }
  },
  "broadcom": {
    "cap": 1661.8,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/AVGO:NASDAQ",
    "place": {
      "city": "Palo Alto",
      "cc": "US",
      "lat": 37.4,
      "lon": -122.14,
      "kind": "head office"
    }
  },
  "amd": {
    "cap": 676.61,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/AMD:NASDAQ",
    "place": {
      "city": "Santa Clara",
      "cc": "US",
      "lat": 37.38,
      "lon": -121.97,
      "kind": "head office"
    }
  },
  "alphabet": {
    "cap": 3277.46,
    "capDate": "2026-12-14",
    "capNote": "That is all of Alphabet. The chip team is one unit of Google.",
    "quote": "https://www.google.com/finance/quote/GOOGL:NASDAQ",
    "place": {
      "city": "Mountain View",
      "cc": "US",
      "lat": 37.42,
      "lon": -122.09,
      "kind": "head office"
    }
  },
  "amazon": {
    "cap": 2738.75,
    "capDate": "2026-12-14",
    "capNote": "That is all of Amazon. Annapurna Labs, which designs its chips, is a subsidiary.",
    "quote": "https://www.google.com/finance/quote/AMZN:NASDAQ",
    "place": {
      "city": "Seattle",
      "cc": "US",
      "lat": 47.62,
      "lon": -122.34,
      "kind": "head office"
    },
    "places": {
      "design": {
        "city": "Austin",
        "cc": "US",
        "lat": 30.4,
        "lon": -97.73,
        "kind": "campus"
      }
    }
  },
  "microsoft": {
    "cap": 3179.82,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/MSFT:NASDAQ",
    "place": {
      "city": "Redmond",
      "cc": "US",
      "lat": 47.64,
      "lon": -122.13,
      "kind": "head office"
    }
  },
  "meta": {
    "cap": 1684.92,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/META:NASDAQ",
    "place": {
      "city": "Menlo Park",
      "cc": "US",
      "lat": 37.48,
      "lon": -122.15,
      "kind": "head office"
    }
  },
  "marvell": {
    "cap": 129.54,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/MRVL:NASDAQ",
    "place": {
      "city": "Santa Clara",
      "cc": "US",
      "lat": 37.41,
      "lon": -121.98,
      "kind": "head office"
    }
  },
  "cerebras": {
    "cap": 24.79,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/CBRS:NASDAQ",
    "place": {
      "city": "Sunnyvale",
      "cc": "US",
      "lat": 37.38,
      "lon": -121.99,
      "kind": "head office"
    }
  },
  "groq": {
    "valuation": {
      "usdBn": 3.5,
      "date": "August 2026",
      "what": "at its Series A funding round, after Nvidia licensed its technology",
      "source": "https://groq.com/newsroom/groq-closes-usd350-million-series-a-building-the-world-s-leading-ai-inference-cloud"
    },
    "place": {
      "city": "Mountain View",
      "cc": "US",
      "lat": 37.39,
      "lon": -122.08,
      "kind": "head office"
    }
  },
  "etched": {
    "valuation": {
      "usdBn": 21,
      "date": "August 2026",
      "what": "at a funding round led by Jane Street, double its value a month earlier",
      "source": "https://techcrunch.com/2026/08/18/etcheds-valuation-doubles-to-21b-in-a-month/"
    },
    "place": {
      "city": "San Jose",
      "cc": "US",
      "lat": 37.32,
      "lon": -121.95,
      "kind": "head office"
    }
  },
  "shinetsu": {
    "cap": 61.24,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/4063:TYO",
    "place": {
      "city": "Nishigo (Shirakawa plant)",
      "cc": "JP",
      "lat": 37.11,
      "lon": 140.16,
      "kind": "plant"
    }
  },
  "sumco": {
    "cap": 4.63,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/3436:TYO",
    "place": {
      "city": "Imari",
      "cc": "JP",
      "lat": 33.31,
      "lon": 129.81,
      "kind": "plant"
    }
  },
  "globalwafers": {
    "cap": 7.84,
    "capDate": "2026-12-14",
    "quote": "https://finance.yahoo.com/quote/6488.TWO/",
    "place": {
      "city": "Hsinchu",
      "cc": "TW",
      "lat": 24.78,
      "lon": 121,
      "kind": "head office"
    }
  },
  "siltronic": {
    "cap": 1.55,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/WAF:ETR",
    "place": {
      "city": "Munich",
      "cc": "DE",
      "lat": 48.14,
      "lon": 11.62,
      "kind": "head office"
    }
  },
  "sksiltron": {
    "valuation": {
      "usdBn": 2.4,
      "date": "July 2026",
      "what": "implied by SK’s agreed sale of a 70.6% stake to Doosan for 2.3 trillion won",
      "note": "The sale had not closed when this was checked.",
      "source": "https://www.koreatimes.co.kr/business/companies/20260731/sk-signs-16-bil-to-sell-chip-materials-firm-sk-siltron-to-doosan"
    },
    "place": {
      "city": "Gumi",
      "cc": "KR",
      "lat": 36.09,
      "lon": 128.41,
      "kind": "plant"
    }
  },
  "skspecialty": {
    "valuation": {
      "usdBn": 2.3,
      "date": "March 2025",
      "what": "implied by Hahn & Company buying an 85% stake for about 2.6 trillion won",
      "source": "https://www.kedglobal.com/newsView/ked202504010003"
    },
    "place": {
      "city": "Yeongju",
      "cc": "KR",
      "lat": 36.83,
      "lon": 128.59,
      "kind": "plant"
    }
  },
  "peric": {
    "cap": 10.62,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/688146:SHA",
    "place": {
      "city": "Handan (Feixiang)",
      "cc": "CN",
      "lat": 36.55,
      "lon": 114.8,
      "kind": "plant"
    }
  },
  "kantodenka": {
    "cap": 0.56,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/4047:TYO",
    "place": {
      "city": "Shibukawa",
      "cc": "JP",
      "lat": 36.49,
      "lon": 139,
      "kind": "plant"
    }
  },
  "centralglass": {
    "cap": 0.74,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/4044:TYO",
    "place": {
      "city": "Ube",
      "cc": "JP",
      "lat": 33.93,
      "lon": 131.28,
      "kind": "plant"
    }
  },
  "foosung": {
    "cap": 0.76,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/093370:KRX",
    "place": {
      "city": "Ulsan",
      "cc": "KR",
      "lat": 35.51,
      "lon": 129.38,
      "kind": "plant"
    }
  },
  "ajinomoto": {
    "cap": 24.74,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/2802:TYO",
    "place": {
      "city": "Kawasaki",
      "cc": "JP",
      "lat": 35.54,
      "lon": 139.72,
      "kind": "plant"
    }
  },
  "nittobo": {
    "cap": 2.68,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/3110:TYO",
    "place": {
      "city": "Fukushima",
      "cc": "JP",
      "lat": 37.74,
      "lon": 140.46,
      "kind": "plant"
    }
  },
  "mgc": {
    "cap": 3.62,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/4182:TYO",
    "place": {
      "city": "Nishigo (Fukushima)",
      "cc": "JP",
      "lat": 37.14,
      "lon": 140.16,
      "kind": "plant"
    }
  },
  "resonac": {
    "cap": 15.69,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/4004:TYO",
    "place": {
      "city": "Tokyo",
      "cc": "JP",
      "lat": 35.66,
      "lon": 139.76,
      "kind": "head office"
    }
  },
  "mitsuikinzoku": {
    "cap": 4.13,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/5706:TYO",
    "place": {
      "city": "Ageo",
      "cc": "JP",
      "lat": 35.96,
      "lon": 139.63,
      "kind": "plant"
    }
  },
  "skhynix": {
    "cap": 639.31,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/000660:KRX",
    "place": {
      "city": "Icheon",
      "cc": "KR",
      "lat": 37.25,
      "lon": 127.48,
      "kind": "campus"
    }
  },
  "samsung": {
    "cap": 847.78,
    "capDate": "2026-12-14",
    "capNote": "That is all of Samsung Electronics. Memory, foundry and packaging are divisions of it.",
    "quote": "https://www.google.com/finance/quote/005930:KRX",
    "place": {
      "city": "Suwon",
      "cc": "KR",
      "lat": 37.26,
      "lon": 127.05,
      "kind": "head office"
    },
    "places": {
      "hbm": {
        "city": "Pyeongtaek",
        "cc": "KR",
        "lat": 37.04,
        "lon": 127.06,
        "kind": "campus"
      },
      "foundry": {
        "city": "Hwaseong",
        "cc": "KR",
        "lat": 37.22,
        "lon": 127.07,
        "kind": "campus"
      },
      "packaging": {
        "city": "Cheonan",
        "cc": "KR",
        "lat": 36.84,
        "lon": 127.12,
        "kind": "plant"
      }
    }
  },
  "micron": {
    "cap": 839.45,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/MU:NASDAQ",
    "place": {
      "city": "Boise",
      "cc": "US",
      "lat": 43.53,
      "lon": -116.15,
      "kind": "head office"
    }
  },
  "cxmt": {
    "cap": 408.21,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/688825:SHA",
    "place": {
      "city": "Hefei",
      "cc": "CN",
      "lat": 31.97,
      "lon": 117.02,
      "kind": "fab"
    }
  },
  "tsmc": {
    "cap": 1607.03,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/2330:TPE",
    "place": {
      "city": "Hsinchu",
      "cc": "TW",
      "lat": 24.78,
      "lon": 121.02,
      "kind": "head office"
    },
    "places": {
      "foundry": {
        "city": "Tainan (Fab 18)",
        "cc": "TW",
        "lat": 23.12,
        "lon": 120.26,
        "kind": "fab"
      },
      "packaging": {
        "city": "Tainan (AP8 packaging plant)",
        "cc": "TW",
        "lat": 23.1,
        "lon": 120.28,
        "kind": "plant"
      }
    }
  },
  "intel": {
    "cap": 275.64,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/INTC:NASDAQ",
    "place": {
      "city": "Santa Clara",
      "cc": "US",
      "lat": 37.39,
      "lon": -121.96,
      "kind": "head office"
    },
    "places": {
      "foundry": {
        "city": "Chandler (Arizona)",
        "cc": "US",
        "lat": 33.24,
        "lon": -111.88,
        "kind": "fab"
      },
      "packaging": {
        "city": "Rio Rancho (New Mexico)",
        "cc": "US",
        "lat": 35.23,
        "lon": -106.65,
        "kind": "plant"
      }
    }
  },
  "smic": {
    "cap": 84.73,
    "capDate": "2026-12-14",
    "capNote": "Worked out on its Hong Kong shares. Its Shanghai shares trade at a different price.",
    "quote": "https://www.google.com/finance/quote/0981:HKG",
    "place": {
      "city": "Shanghai",
      "cc": "CN",
      "lat": 31.2,
      "lon": 121.62,
      "kind": "head office"
    }
  },
  "rapidus": {
    "valuation": {
      "usdBn": 2.7,
      "kind": "raised",
      "date": "June 2026",
      "what": "raised in equity so far (¥425 billion), ¥250 billion of it from the Japanese government",
      "source": "https://www.design-reuse.com/news/202530620-rapidus-completes-150-billion-yen-funding-round-from-japan-government/"
    },
    "place": {
      "city": "Chitose",
      "cc": "JP",
      "lat": 42.79,
      "lon": 141.71,
      "kind": "fab"
    }
  },
  "ibiden": {
    "cap": 20.02,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/4062:TYO",
    "place": {
      "city": "Ogaki",
      "cc": "JP",
      "lat": 35.36,
      "lon": 136.61,
      "kind": "head office"
    }
  },
  "unimicron": {
    "cap": 30.05,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/3037:TPE",
    "place": {
      "city": "Taoyuan (Guishan)",
      "cc": "TW",
      "lat": 24.99,
      "lon": 121.32,
      "kind": "head office"
    }
  },
  "shinko": {
    "valuation": {
      "usdBn": 4.3,
      "date": "completed March 2025",
      "what": "the price at which it was taken private (¥684.9 billion), agreed in 2023",
      "source": "https://ca.finance.yahoo.com/news/2-japan-state-backed-jic-062735726.html"
    },
    "place": {
      "city": "Nagano",
      "cc": "JP",
      "lat": 36.6,
      "lon": 138.19,
      "kind": "head office"
    }
  },
  "ats": {
    "cap": 4.33,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/ATS:VIE",
    "place": {
      "city": "Leoben",
      "cc": "AT",
      "lat": 47.36,
      "lon": 15.07,
      "kind": "head office"
    }
  },
  "nanya": {
    "cap": 10.08,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/8046:TPE",
    "place": {
      "city": "Taoyuan (Luzhu)",
      "cc": "TW",
      "lat": 25.05,
      "lon": 121.29,
      "kind": "head office"
    }
  },
  "ase": {
    "cap": 67.27,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/3711:TPE",
    "place": {
      "city": "Kaohsiung (Nanzih)",
      "cc": "TW",
      "lat": 22.72,
      "lon": 120.3,
      "kind": "campus"
    }
  },
  "amkor": {
    "cap": 7.36,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/AMKR:NASDAQ",
    "place": {
      "city": "Tempe",
      "cc": "US",
      "lat": 33.34,
      "lon": -111.9,
      "kind": "head office"
    }
  },
  "foxconn": {
    "cap": 88.92,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/2317:TPE",
    "place": {
      "city": "New Taipei (Tucheng)",
      "cc": "TW",
      "lat": 24.97,
      "lon": 121.42,
      "kind": "head office"
    },
    "places": {
      "assembly": {
        "city": "Taoyuan (Luzhu), its AI server plant",
        "cc": "TW",
        "lat": 25.06,
        "lon": 121.28,
        "kind": "plant"
      }
    }
  },
  "wistron": {
    "cap": 15.19,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/3231:TPE",
    "place": {
      "city": "Taipei (Neihu)",
      "cc": "TW",
      "lat": 25.06,
      "lon": 121.58,
      "kind": "head office"
    }
  },
  "quanta": {
    "cap": 32.84,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/2382:TPE",
    "place": {
      "city": "Taoyuan (Guishan)",
      "cc": "TW",
      "lat": 25.06,
      "lon": 121.36,
      "kind": "head office"
    }
  },
  "wiwynn": {
    "cap": 24.64,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/6669:TPE",
    "place": {
      "city": "New Taipei (Xizhi)",
      "cc": "TW",
      "lat": 25.06,
      "lon": 121.65,
      "kind": "head office"
    }
  },
  "inventec": {
    "cap": 4.28,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/2356:TPE",
    "place": {
      "city": "Taipei (Shilin)",
      "cc": "TW",
      "lat": 25.08,
      "lon": 121.52,
      "kind": "head office"
    }
  },
  "oracle": {
    "cap": 307.41,
    "capDate": "2026-12-14",
    "quote": "https://www.google.com/finance/quote/ORCL:NYSE",
    "place": {
      "city": "Austin",
      "cc": "US",
      "lat": 30.24,
      "lon": -97.72,
      "kind": "head office"
    }
  }
};
