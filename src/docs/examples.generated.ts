// Real tool results captured from the running server on 2026-11-26, shown pretty-printed.
// The server itself returns compact JSON. Live market data changes constantly.

export const SEARCH_MARKETS_RESPONSE = `{
  "query": "iran",
  "count": 1,
  "markets": [
    {
      "id": "3399468",
      "slug": "israel-x-iran-ceasefire-continues-through-december-31-415",
      "question": "Israel x Iran ceasefire continues through December 31?",
      "category": null,
      "conditionId": "0x1c4c6a698f0591ddf0c96e1beb56f8c75112ef849331bf3b0388f14830a7421d",
      "status": {
        "active": true,
        "closed": false,
        "archived": false,
        "acceptingOrders": true,
        "resolutionStatus": null,
        "startDate": "2026-08-07T14:30:17.224Z",
        "endDate": "2026-12-31T20:29:00Z",
        "closedTime": null
      },
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "34732988886981510167874389845708832808627284379840131351229635795767825787404",
          "price": 0.735
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "63915287271940688064870172991436489775587541335457370355314489349033951709373",
          "price": 0.265
        }
      ],
      "impliedProbabilityYes": 0.735,
      "prices": {
        "bestBid": 0.73,
        "bestAsk": 0.74,
        "lastTradePrice": 0.73,
        "spread": 0.01
      },
      "priceChange": {
        "1h": null,
        "1d": 0.01,
        "1w": 0.11,
        "1m": 0.345,
        "1y": null
      },
      "volume": {
        "total": 3821986.4393699993,
        "last24h": 68231.59440300001,
        "last1w": 721275.175868,
        "last1m": 2580026.973981,
        "last1y": 3822061.43937
      },
      "liquidity": 43780.8746,
      "events": [],
      "tags": [],
      "event": {
        "id": "711714",
        "slug": "israel-x-iran-ceasefire-continues-throughptptpt-20260716224448963",
        "title": "Israel x Iran ceasefire continues through...?",
        "category": null,
        "active": true,
        "closed": false,
        "volume24h": 295833.867252,
        "volume": 63138829.39984801,
        "liquidity": 187327.2618,
        "marketCount": 46
      }
    }
  ],
  "truncated": true,
  "hasMore": true,
  "nextCursor": "odds1.eyJxIjoiaXJhbiIsInMiOjF9",
  "note": "Result limit reached before the end of this page of results. Pass nextCursor to continue; no markets are skipped."
}`;

export const GET_MARKET_RESPONSE = `{
  "market": {
    "id": "665374",
    "slug": "will-the-us-invade-iran-before-2027",
    "question": "Will the U.S. invade Iran before 2027?",
    "category": null,
    "conditionId": "0x5db999fad322cea2914535aae5517060c3f80ad6d8c0231cde2124a434d16846",
    "status": {
      "active": true,
      "closed": false,
      "archived": false,
      "acceptingOrders": true,
      "resolutionStatus": null,
      "startDate": "2025-11-05T17:52:17.414Z",
      "endDate": "2027-01-01T04:59:00Z",
      "closedTime": null
    },
    "outcomes": [
      {
        "outcome": "yes",
        "label": "Yes",
        "tokenId": "55115078421062885512539156303747803058407616201213034911037320915726138659123",
        "price": 0.055
      },
      {
        "outcome": "no",
        "label": "No",
        "tokenId": "1910830010387565971650098373488592514702818137344973088263643820608151819241",
        "price": 0.945
      }
    ],
    "impliedProbabilityYes": 0.055,
    "prices": {
      "bestBid": 0.05,
      "bestAsk": 0.06,
      "lastTradePrice": 0.06,
      "spread": 0.01
    },
    "priceChange": {
      "1h": null,
      "1d": null,
      "1w": -0.01,
      "1m": -0.13,
      "1y": -0.02
    },
    "volume": {
      "total": 81780690.384059,
      "last24h": 49406.45970400001,
      "last1w": 1035291.231886,
      "last1m": 6249984.310772,
      "last1y": 81781290.73897499
    },
    "liquidity": 294316.0356,
    "events": [
      {
        "id": "73130",
        "slug": "will-the-us-invade-iran-before-2027",
        "title": "Will the U.S. invade Iran before 2027?"
      }
    ],
    "tags": [],
    "description": "This market will resolve to \\"Yes\\" if the United States commences a military offensive intended to establish control over any portion of Iran by December 31, 2026, 11:59 PM ET. Otherwise, this market will resolve to \\"No\\".\\n\\nFor the purposes of this market, land de facto controlled by Iran or the United States as of November 4, 2025 12:00 PM ET, will be considered the sovereign territory of that country.\\n\\nThe resolution source for this market will be a consensus of credible sources.",
    "resolutionSource": ""
  }
}`;

export const GET_MARKET_HISTORY_RESPONSE = `{
  "market": {
    "id": "665374",
    "slug": "will-the-us-invade-iran-before-2027",
    "question": "Will the U.S. invade Iran before 2027?"
  },
  "outcome": {
    "outcome": "yes",
    "label": "Yes",
    "tokenId": "55115078421062885512539156303747803058407616201213034911037320915726138659123"
  },
  "interval": "1w",
  "totalPoints": 2013,
  "returnedPoints": 3,
  "seriesTruncated": false,
  "summary": {
    "firstPrice": 0.075,
    "lastPrice": 0.055,
    "change": -0.02,
    "min": 0.055,
    "max": 0.095
  },
  "points": [
    {
      "time": "2026-11-19T20:45:00.000Z",
      "timestampMs": 1795121100000,
      "price": 0.075,
      "resolutionSeconds": 300
    },
    {
      "time": "2026-11-23T08:35:00.000Z",
      "timestampMs": 1795422900000,
      "price": 0.065,
      "resolutionSeconds": 300
    },
    {
      "time": "2026-11-26T20:42:27.000Z",
      "timestampMs": 1795725747000,
      "price": 0.055,
      "resolutionSeconds": 0
    }
  ]
}`;

export const GET_TRENDING_MARKETS_RESPONSE = `{
  "rankedBy": "volume24hr (descending)",
  "count": 1,
  "markets": [
    {
      "rank": 1,
      "id": "6747201",
      "slug": "nfl-chi-det-2026-11-26",
      "question": "Bears vs. Lions",
      "category": null,
      "conditionId": "0xb5af1a1657125484fef6159ea091da17942ffc17b551439aa8b8b0cd4180c2a8",
      "status": {
        "active": true,
        "closed": false,
        "archived": false,
        "acceptingOrders": true,
        "resolutionStatus": null,
        "startDate": "2026-11-06T13:00:53Z",
        "endDate": "2026-11-26T18:00:00Z",
        "closedTime": null
      },
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Bears",
          "tokenId": "18446774628160075455890991822915367524667380763920986553665573244597947938037",
          "price": 0.355
        },
        {
          "outcome": "no",
          "label": "Lions",
          "tokenId": "13152889115545113434345522041391583644545107719860108892712511346180649736150",
          "price": 0.645
        }
      ],
      "impliedProbabilityYes": 0.355,
      "prices": {
        "bestBid": 0.35,
        "bestAsk": 0.36,
        "lastTradePrice": 0.35,
        "spread": 0.01
      },
      "priceChange": {
        "1h": 0.07,
        "1d": -0.17,
        "1w": -0.225,
        "1m": null,
        "1y": null
      },
      "volume": {
        "total": 3520833.605839,
        "last24h": 3467785.6697259997,
        "last1w": 3563524.6252099993,
        "last1m": 3563675.0790949995,
        "last1y": 3563675.0790949995
      },
      "liquidity": 500225.4491,
      "events": [
        {
          "id": "1324980",
          "slug": "nfl-chi-det-2026-11-26",
          "title": "Bears vs. Lions"
        }
      ],
      "tags": []
    }
  ]
}`;

export const COMPARE_MARKETS_RESPONSE = `{
  "requested": 2,
  "succeeded": 2,
  "failedCount": 0,
  "markets": [
    {
      "requested": "will-the-us-invade-iran-before-2027",
      "id": "665374",
      "slug": "will-the-us-invade-iran-before-2027",
      "question": "Will the U.S. invade Iran before 2027?",
      "category": null,
      "conditionId": "0x5db999fad322cea2914535aae5517060c3f80ad6d8c0231cde2124a434d16846",
      "status": {
        "active": true,
        "closed": false,
        "archived": false,
        "acceptingOrders": true,
        "resolutionStatus": null,
        "startDate": "2025-11-05T17:52:17.414Z",
        "endDate": "2027-01-01T04:59:00Z",
        "closedTime": null
      },
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "55115078421062885512539156303747803058407616201213034911037320915726138659123",
          "price": 0.055
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "1910830010387565971650098373488592514702818137344973088263643820608151819241",
          "price": 0.945
        }
      ],
      "impliedProbabilityYes": 0.055,
      "prices": {
        "bestBid": 0.05,
        "bestAsk": 0.06,
        "lastTradePrice": 0.06,
        "spread": 0.01
      },
      "priceChange": {
        "1h": null,
        "1d": null,
        "1w": -0.01,
        "1m": -0.13,
        "1y": -0.02
      },
      "volume": {
        "total": 81780690.384059,
        "last24h": 49406.45970400001,
        "last1w": 1035291.231886,
        "last1m": 6249984.310772,
        "last1y": 81781290.73897499
      },
      "liquidity": 294316.0356,
      "events": [
        {
          "id": "73130",
          "slug": "will-the-us-invade-iran-before-2027",
          "title": "Will the U.S. invade Iran before 2027?"
        }
      ],
      "tags": []
    },
    {
      "requested": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
      "id": "703257",
      "slug": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
      "question": "Will the US confirm that aliens exist before 2027?",
      "category": null,
      "conditionId": "0x747dc809fb79e1b05be09c42d6179459a58de2ef3e40f02484a4e1260f741f75",
      "status": {
        "active": true,
        "closed": false,
        "archived": false,
        "acceptingOrders": true,
        "resolutionStatus": null,
        "startDate": "2025-11-25T18:05:19.721Z",
        "endDate": "2027-01-01T04:59:00Z",
        "closedTime": null
      },
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "107505882767731489358349912513945399560393482969656700824895970500493757150417",
          "price": 0.0135
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "7305630249804085635496399869905769372294302716159034447326228509068694952392",
          "price": 0.9865
        }
      ],
      "impliedProbabilityYes": 0.0135,
      "prices": {
        "bestBid": 0.013,
        "bestAsk": 0.014,
        "lastTradePrice": 0.016,
        "spread": 0.001
      },
      "priceChange": {
        "1h": -0.001,
        "1d": -0.002,
        "1w": null,
        "1m": -0.0265,
        "1y": -0.0765
      },
      "volume": {
        "total": 47966468.42466501,
        "last24h": 468766.9145759999,
        "last1w": 1102432.5394720002,
        "last1m": 5026775.74863,
        "last1y": 47966145.311629
      },
      "liquidity": 2771129.33899,
      "events": [
        {
          "id": "90177",
          "slug": "will-the-us-confirm-that-aliens-exist-before-2027",
          "title": "Will the US confirm that aliens exist by...?"
        }
      ],
      "tags": []
    }
  ],
  "failed": []
}`;

export const NOT_FOUND_ERROR_RESPONSE = `{
  "error": {
    "code": "not_found",
    "message": "slug not found",
    "retryable": false
  },
  "context": {
    "tool": "get_market",
    "slug": "no-such-market-slug"
  }
}`;

export const VALIDATION_ERROR_RESPONSE = `Input validation error: Invalid arguments for tool get_market: Provide exactly one market identifier: either \`id\` or \`slug\`.`;


// Added for v0.2.0: real results captured from the running server on 2026-12-01, shown pretty-printed.

export const GET_ORDER_BOOK_RESPONSE = `{
  "market": {
    "id": "665374",
    "slug": "will-the-us-invade-iran-before-2027",
    "question": "Will the U.S. invade Iran before 2027?"
  },
  "outcome": {
    "outcome": "yes",
    "label": "Yes",
    "tokenId": "55115078421062885512539156303747803058407616201213034911037320915726138659123"
  },
  "depth": 3,
  "book": {
    "timestamp": "2026-12-01T13:47:58.209Z",
    "hash": "7f61d2210f11eefd05b80142a9858cae8f293e14",
    "tickSize": 0.001,
    "minOrderSize": 5,
    "negRisk": false,
    "lastTradePrice": 0.966
  },
  "summary": {
    "bestBid": 0.032,
    "bestAsk": 0.034,
    "midpoint": 0.033,
    "spread": 0.002,
    "bidLevels": 32,
    "askLevels": 119,
    "bidSizeTotal": 2294809.85,
    "askSizeTotal": 564434.11
  },
  "bids": [
    {
      "price": 0.032,
      "size": 33047.99,
      "cumulativeSize": 33047.99
    },
    {
      "price": 0.031,
      "size": 578.08,
      "cumulativeSize": 33626.07
    },
    {
      "price": 0.03,
      "size": 56814.86,
      "cumulativeSize": 90440.93
    }
  ],
  "asks": [
    {
      "price": 0.034,
      "size": 1213.32,
      "cumulativeSize": 1213.32
    },
    {
      "price": 0.035,
      "size": 655,
      "cumulativeSize": 1868.32
    },
    {
      "price": 0.036,
      "size": 966.5,
      "cumulativeSize": 2834.82
    }
  ],
  "truncated": true
}`;

export const GET_MARKET_PRICES_RESPONSE = `{
  "requested": 2,
  "succeeded": 2,
  "failedCount": 0,
  "markets": [
    {
      "requested": "will-the-us-invade-iran-before-2027",
      "market": {
        "id": "665374",
        "slug": "will-the-us-invade-iran-before-2027",
        "question": "Will the U.S. invade Iran before 2027?"
      },
      "impliedProbabilityYes": 0.033,
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "55115078421062885512539156303747803058407616201213034911037320915726138659123",
          "midpoint": 0.033,
          "bestBid": 0.032,
          "bestAsk": 0.034
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "1910830010387565971650098373488592514702818137344973088263643820608151819241",
          "midpoint": 0.967,
          "bestBid": 0.966,
          "bestAsk": 0.968
        }
      ]
    },
    {
      "requested": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
      "market": {
        "id": "703257",
        "slug": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
        "question": "Will the US confirm that aliens exist before 2027?"
      },
      "impliedProbabilityYes": 0.0135,
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "107505882767731489358349912513945399560393482969656700824895970500493757150417",
          "midpoint": 0.0135,
          "bestBid": 0.013,
          "bestAsk": 0.014
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "7305630249804085635496399869905769372294302716159034447326228509068694952392",
          "midpoint": 0.9865,
          "bestBid": 0.986,
          "bestAsk": 0.987
        }
      ]
    }
  ],
  "failed": []
}`;

export const GET_MARKET_SPREAD_RESPONSE = `{
  "requested": 2,
  "succeeded": 2,
  "failedCount": 0,
  "markets": [
    {
      "requested": "will-the-us-invade-iran-before-2027",
      "market": {
        "id": "665374",
        "slug": "will-the-us-invade-iran-before-2027",
        "question": "Will the U.S. invade Iran before 2027?"
      },
      "spreadYes": 0.002,
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "55115078421062885512539156303747803058407616201213034911037320915726138659123",
          "spread": 0.002
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "1910830010387565971650098373488592514702818137344973088263643820608151819241",
          "spread": 0.002
        }
      ]
    },
    {
      "requested": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
      "market": {
        "id": "703257",
        "slug": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
        "question": "Will the US confirm that aliens exist before 2027?"
      },
      "spreadYes": 0.001,
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "107505882767731489358349912513945399560393482969656700824895970500493757150417",
          "spread": 0.001
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "7305630249804085635496399869905769372294302716159034447326228509068694952392",
          "spread": 0.001
        }
      ]
    }
  ],
  "failed": []
}`;

export const GET_LAST_TRADE_PRICES_RESPONSE = `{
  "requested": 2,
  "succeeded": 2,
  "failedCount": 0,
  "markets": [
    {
      "requested": "will-the-us-invade-iran-before-2027",
      "market": {
        "id": "665374",
        "slug": "will-the-us-invade-iran-before-2027",
        "question": "Will the U.S. invade Iran before 2027?"
      },
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "55115078421062885512539156303747803058407616201213034911037320915726138659123",
          "lastTradePrice": 0.032,
          "lastTradeSide": "SELL"
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "1910830010387565971650098373488592514702818137344973088263643820608151819241",
          "lastTradePrice": 0.966,
          "lastTradeSide": "SELL"
        }
      ]
    },
    {
      "requested": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
      "market": {
        "id": "703257",
        "slug": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
        "question": "Will the US confirm that aliens exist before 2027?"
      },
      "outcomes": [
        {
          "outcome": "yes",
          "label": "Yes",
          "tokenId": "107505882767731489358349912513945399560393482969656700824895970500493757150417",
          "lastTradePrice": 0.013,
          "lastTradeSide": "SELL"
        },
        {
          "outcome": "no",
          "label": "No",
          "tokenId": "7305630249804085635496399869905769372294302716159034447326228509068694952392",
          "lastTradePrice": 0.987,
          "lastTradeSide": "BUY"
        }
      ]
    }
  ],
  "failed": []
}`;

export const GET_OPEN_INTEREST_RESPONSE = `{
  "scope": "markets",
  "requested": 2,
  "succeeded": 2,
  "failedCount": 0,
  "markets": [
    {
      "requested": "will-the-us-invade-iran-before-2027",
      "market": {
        "id": "665374",
        "slug": "will-the-us-invade-iran-before-2027",
        "question": "Will the U.S. invade Iran before 2027?"
      },
      "conditionId": "0x5db999fad322cea2914535aae5517060c3f80ad6d8c0231cde2124a434d16846",
      "openInterestUsdc": 6304852.60493
    },
    {
      "requested": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
      "market": {
        "id": "703257",
        "slug": "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
        "question": "Will the US confirm that aliens exist before 2027?"
      },
      "conditionId": "0x747dc809fb79e1b05be09c42d6179459a58de2ef3e40f02484a4e1260f741f75",
      "openInterestUsdc": 8543686.851551
    }
  ],
  "failed": []
}`;

export const GET_OPEN_INTEREST_GLOBAL_RESPONSE = `{
  "scope": "global",
  "openInterestUsdc": 302826222.001894
}`;

export const GET_MARKET_HOLDERS_RESPONSE = `{
  "market": {
    "id": "665374",
    "slug": "will-the-us-invade-iran-before-2027",
    "question": "Will the U.S. invade Iran before 2027?"
  },
  "conditionId": "0x5db999fad322cea2914535aae5517060c3f80ad6d8c0231cde2124a434d16846",
  "limitPerOutcome": 2,
  "outcomes": [
    {
      "outcome": "yes",
      "label": "Yes",
      "tokenId": "55115078421062885512539156303747803058407616201213034911037320915726138659123",
      "holderCount": 2,
      "holders": [
        {
          "wallet": "0x0a854897a06d4999e5b2dde5693609f1428ffe9d",
          "shares": 1066378.989352,
          "name": "TheQuietRisk",
          "pseudonym": "Murky-Sleepiness",
          "verified": false
        },
        {
          "wallet": "0x696de7b6e43f45378f60402b9fccff9c7484f89d",
          "shares": 925759.011314,
          "name": "xm39",
          "pseudonym": "Miniature-Parameter",
          "verified": false
        }
      ]
    },
    {
      "outcome": "no",
      "label": "No",
      "tokenId": "1910830010387565971650098373488592514702818137344973088263643820608151819241",
      "holderCount": 2,
      "holders": [
        {
          "wallet": "0xad96914d7762dac84ebbabafe366ae8ff24dd498",
          "shares": 332939.580858,
          "name": "0xAD96914D7762DAC84EbBABAfE366AE8ff24Dd49",
          "pseudonym": "Detailed-Poison",
          "verified": false
        },
        {
          "wallet": "0xbaa2bcb5439e985ce4ccf815b4700027d1b92c73",
          "shares": 274692.214409,
          "name": "denizz",
          "pseudonym": "Illustrious-Spectacles",
          "verified": false
        }
      ]
    }
  ],
  "hasMore": true,
  "nextCursor": "eyJkYXRhIjp7InR5cGUiOiJob2xkZXJzIiwicGFyYW1zIjp7ImwiOjIsIm8iOjJ9fSwic2lnIjoiMzRkMDFlYzU0ZjdlZmRhMjdmZTE4ZDZmNjZjZmU0OTAifQ"
}`;

export const GET_PUBLIC_TRADES_RESPONSE = `{
  "scope": "market",
  "market": {
    "id": "665374",
    "slug": "will-the-us-invade-iran-before-2027",
    "question": "Will the U.S. invade Iran before 2027?"
  },
  "count": 2,
  "trades": [
    {
      "time": "2026-12-01T13:38:13.000Z",
      "timestampMs": 1796132293000,
      "side": "SELL",
      "outcome": "No",
      "outcomeIndex": 1,
      "price": 0.966,
      "shares": 200,
      "valueUsdc": 193.2,
      "assetId": "1910830010387565971650098373488592514702818137344973088263643820608151819241",
      "conditionId": "0x5db999fad322cea2914535aae5517060c3f80ad6d8c0231cde2124a434d16846",
      "market": {
        "title": "Will the U.S. invade Iran before 2027?",
        "slug": "will-the-us-invade-iran-before-2027",
        "eventSlug": "will-the-us-invade-iran-before-2027"
      },
      "trader": {
        "wallet": "0x7dd0ef80b582891d0961ec9cfc65a4d8cae12b4b",
        "name": "horatio",
        "pseudonym": "Oblong-Revascularisation"
      },
      "transactionHash": "0xcb1b078b5301be02f89b0e1e85566c3a7a70f324d09dd0069340fb654de12dfc"
    },
    {
      "time": "2026-12-01T13:29:02.000Z",
      "timestampMs": 1796131742000,
      "side": "SELL",
      "outcome": "Yes",
      "outcomeIndex": 0,
      "price": 0.032,
      "shares": 130,
      "valueUsdc": 4.16,
      "assetId": "55115078421062885512539156303747803058407616201213034911037320915726138659123",
      "conditionId": "0x5db999fad322cea2914535aae5517060c3f80ad6d8c0231cde2124a434d16846",
      "market": {
        "title": "Will the U.S. invade Iran before 2027?",
        "slug": "will-the-us-invade-iran-before-2027",
        "eventSlug": "will-the-us-invade-iran-before-2027"
      },
      "trader": {
        "wallet": "0x3ac612e9bc7e6bd549b05336b9cdec3af348783e",
        "name": "Bullships14",
        "pseudonym": "Misguided-Lava"
      },
      "transactionHash": "0x48ab39f3ce6679d48febccee1dc0750fa01c5cc1e9ce3787d10fd01f9c124863"
    }
  ],
  "hasMore": true,
  "nextCursor": "eyJkYXRhIjp7InR5cGUiOiJ0cmFkZXMiLCJwYXJhbXMiOnsibCI6MiwidHMiOjE3OTYxMzE3NDIsInNxIjoiOTgyODQxNzIwMDAxNzAxNzMwIiwiZCI6Mn19LCJzaWciOiI5MzQyNTNjZmUwZmVhMWFmYTBlMTkxOTZkY2Q3ZjU0MSJ9"
}`;

export const SEARCH_EVENTS_RESPONSE = `{
  "query": "iran",
  "count": 1,
  "events": [
    {
      "id": "711714",
      "slug": "israel-x-iran-ceasefire-continues-throughptptpt-20260716224448963",
      "title": "Israel x Iran ceasefire continues through...?",
      "category": null,
      "active": true,
      "closed": false,
      "volume24h": 546134.4437170001,
      "volume": 64597940.221858,
      "liquidity": 472982.71316,
      "marketCount": 53,
      "openInterest": 2515779.466829,
      "startDate": "2026-07-16T23:11:24.825515Z",
      "endDate": "2026-12-31T20:29:00Z",
      "tags": [
        {
          "id": "78",
          "slug": "iran",
          "label": "Iran"
        },
        {
          "id": "180",
          "slug": "israel",
          "label": "Israel"
        },
        {
          "id": "100265",
          "slug": "geopolitics",
          "label": "Geopolitics"
        },
        {
          "id": "104064",
          "slug": "israel-x-iran",
          "label": "Israel x Iran"
        },
        {
          "id": "104793",
          "slug": "israel-election",
          "label": "Israel Election"
        },
        {
          "id": "104010",
          "slug": "diplomacy-ceasefire",
          "label": "Iran Ceasefire"
        }
      ],
      "markets": [
        {
          "id": "3902370",
          "slug": "israel-x-iran-ceasefire-continues-through-november-30",
          "question": "Israel x Iran ceasefire continues through November 30?",
          "closed": false,
          "impliedProbabilityYes": 0.9965,
          "volume24h": 223040.750942
        },
        {
          "id": "6367369",
          "slug": "israel-x-iran-ceasefire-continues-through-december-15",
          "question": "Israel x Iran ceasefire continues through December 15?",
          "closed": false,
          "impliedProbabilityYes": 0.865,
          "volume24h": 148804.599324
        }
      ],
      "marketsTruncated": true
    }
  ],
  "hasMore": true,
  "nextCursor": "eyJvZmZzZXQiOjIsInBhZ2VTaXplIjoxfQ=="
}`;
