# Gaming prices

Customer unit price = ceil(Eneba purchase USD * 3.7 + 5) TND.
Round upward for EACH unit, then multiply quantities and add the basket.
9.01 TND becomes 10 TND; 9 TND stays 9 TND.
Integer millimes are used internally; customers see whole TND.

Edit `src/gamingPurchasePrices.json` using catalog game IDs and exact package labels.
Packages in this file replace the generic catalog package list. Each offer records
`usd`, the exact `region`, `sourceUrl`, and `checkedAt`.
Global takes priority, followed by Europe. European country offers also record
`regionGroup: Europe`; their country/account restriction remains in the package
label and basket. Trials must stay explicitly labeled TRIAL.
Gift-card face value/currency is distinct from the USD purchase cost.

Prices are advertised listing snapshots, not a live Eneba integration or checkout
quotes. Confirm current costs and account eligibility before accepting an order.
Never replace missing prices with zero, a gift-card face value, or an unrelated
product returned by Eneba's fuzzy search.

## Coverage checked on 2026-10-18

17 products / 66 priced packages.

| Product | Package | Purchase USD | Customer TND | Region | Source |
|---|---|---:|---:|---|---|
| free-fire | 110 Diamonds | 0.98 | 9 | Global | [Eneba](https://www.eneba.com/us/store/garena-free-fire-diamonds) |
| free-fire | 231 Diamonds | 1.98 | 13 | Global | [Eneba](https://www.eneba.com/us/store/garena-free-fire-diamonds) |
| free-fire | 583 Diamonds | 4.91 | 24 | Global | [Eneba](https://www.eneba.com/us/store/garena-free-fire-diamonds) |
| free-fire | 1188 Diamonds | 9.87 | 42 | Global | [Eneba](https://www.eneba.com/us/store/garena-free-fire-diamonds) |
| free-fire | 2420 Diamonds | 20.24 | 80 | Global | [Eneba](https://www.eneba.com/us/store/garena-free-fire-diamonds) |
| pubg-mobile | 60 UC | 0.92 | 9 | Global | [Eneba](https://www.eneba.com/store/all?drms%5B%5D=midasbuy) |
| pubg-mobile | 300 + 25 UC | 4.70 | 23 | Global | [Eneba](https://www.eneba.com/store/all?drms%5B%5D=midasbuy) |
| pubg-mobile | 600 + 60 UC | 9.39 | 40 | Global | [Eneba](https://www.eneba.com/store/all?drms%5B%5D=midasbuy) |
| pubg-mobile | 1500 + 300 UC | 23.72 | 93 | Global | [Eneba](https://www.eneba.com/store/all?drms%5B%5D=midasbuy) |
| pubg-mobile | 3000 + 850 UC | 46.31 | 177 | Global | [Eneba](https://www.eneba.com/store/all?drms%5B%5D=midasbuy) |
| pubg-mobile | 6000 + 2100 UC | 93.87 | 353 | Global | [Eneba](https://www.eneba.com/store/all?drms%5B%5D=midasbuy) |
| ea-sports-fc | FC 26 Standard - PC / EA App | 41.74 | 160 | Global | [Eneba](https://www.eneba.com/gb/promo/ea-sports-fc26) |
| fortnite | 1000 V-Bucks gift card | 26.76 | 105 | Global | [Eneba](https://www.eneba.com/ca/collection/fortnite-v-bucks-gift-cards/) |
| fortnite | 2800 V-Bucks gift card | 78.40 | 296 | Global | [Eneba](https://www.eneba.com/ca/collection/fortnite-v-bucks-gift-cards/) |
| fortnite | 5000 V-Bucks gift card | 81.71 | 308 | Global | [Eneba](https://www.eneba.com/ca/collection/fortnite-v-bucks-gift-cards/) |
| fortnite | 13500 V-Bucks gift card | 105.59 | 396 | Global | [Eneba](https://www.eneba.com/ca/collection/fortnite-v-bucks-gift-cards/) |
| mobile-legends | 11 Diamonds - Mobilelegends.com | 0.21 | 6 | Global | [Eneba](https://www.eneba.com/us/store/mobile-legends-diamonds?af_id=hub&itm_content=game_marketplace) |
| mobile-legends | 55 Diamonds - Mobilelegends.com | 1.07 | 9 | Global | [Eneba](https://www.eneba.com/us/store/mobile-legends-diamonds?af_id=hub&itm_content=game_marketplace) |
| mobile-legends | 275 Diamonds - Mobilelegends.com | 5.30 | 25 | Global | [Eneba](https://www.eneba.com/us/store/mobile-legends-diamonds?af_id=hub&itm_content=game_marketplace) |
| mobile-legends | 565 Diamonds - Mobilelegends.com | 10.61 | 45 | Global | [Eneba](https://www.eneba.com/us/store/mobile-legends-diamonds?af_id=hub&itm_content=game_marketplace) |
| mobile-legends | 1155 Diamonds - Mobilelegends.com | 21.33 | 84 | Global | [Eneba](https://www.eneba.com/us/store/mobile-legends-diamonds?af_id=hub&itm_content=game_marketplace) |
| mobile-legends | 6000 Diamonds - Mobilelegends.com | 105.60 | 396 | Global | [Eneba](https://www.eneba.com/us/store/mobile-legends-diamonds?af_id=hub&itm_content=game_marketplace) |
| robux | 100 Robux | 1.54 | 11 | Global | [Eneba](https://www.eneba.com/us/store/roblox) |
| robux | 200 Robux | 2.84 | 16 | Global | [Eneba](https://www.eneba.com/us/store/roblox) |
| robux | 500 Robux | 6.76 | 31 | Global | [Eneba](https://www.eneba.com/us/store/roblox) |
| robux | 800 Robux | 8.86 | 38 | Global | [Eneba](https://www.eneba.com/us/store/roblox) |
| robux | 1000 Robux | 10.99 | 46 | Global | [Eneba](https://www.eneba.com/us/store/roblox) |
| robux | 2000 Robux | 21.95 | 87 | Global | [Eneba](https://www.eneba.com/us/store/roblox) |
| minecraft | Java & Bedrock Edition - PC / Official website | 18.11 | 73 | Global | [Eneba](https://www.eneba.com/us/store/minecraft-games) |
| netflix | 25 EUR gift card | 26.45 | 103 | Europe | [Eneba](https://www.eneba.com/us/store/netflix-gift-cards?enb_campaign=netflix_activation&enb_medium=faq_link&enb_source=eneba) |
| netflix | 30 EUR gift card | 32.47 | 126 | Europe | [Eneba](https://www.eneba.com/us/store/netflix-gift-cards?enb_campaign=netflix_activation&enb_medium=faq_link&enb_source=eneba) |
| netflix | 50 EUR gift card | 55.19 | 210 | Europe | [Eneba](https://www.eneba.com/us/store/netflix-gift-cards?enb_campaign=netflix_activation&enb_medium=faq_link&enb_source=eneba) |
| netflix | 100 EUR gift card | 111.53 | 418 | Europe | [Eneba](https://www.eneba.com/us/store/netflix-gift-cards?enb_campaign=netflix_activation&enb_medium=faq_link&enb_source=eneba) |
| xbox | 5 EUR gift card | 5.30 | 25 | Europe | [Eneba](https://www.eneba.com/us/store/xbox-gift-cards) |
| xbox | 15 EUR gift card | 15.19 | 62 | Europe | [Eneba](https://www.eneba.com/us/store/xbox-gift-cards) |
| xbox | 20 EUR gift card | 20.26 | 80 | Europe | [Eneba](https://www.eneba.com/us/store/xbox-gift-cards) |
| xbox | 25 EUR gift card | 25.10 | 98 | Europe | [Eneba](https://www.eneba.com/us/store/xbox-gift-cards) |
| xbox | 30 EUR gift card | 29.81 | 116 | Europe | [Eneba](https://www.eneba.com/us/store/xbox-gift-cards) |
| xbox | 50 EUR gift card | 51.62 | 196 | Europe | [Eneba](https://www.eneba.com/us/store/xbox-gift-cards) |
| xbox | 75 EUR gift card | 77.31 | 292 | Europe | [Eneba](https://www.eneba.com/us/store/xbox-gift-cards) |
| xbox | 100 EUR gift card | 104.21 | 391 | Europe | [Eneba](https://www.eneba.com/us/store/xbox-gift-cards) |
| google-play-gift-card | 15 EUR gift card | 16.91 | 68 | Europe | [Eneba](https://www.eneba.com/us/store/google-play-gift-cards?itm_content=game_marketplace) |
| google-play-gift-card | 20 EUR gift card | 22.88 | 90 | Europe | [Eneba](https://www.eneba.com/us/store/google-play-gift-cards?itm_content=game_marketplace) |
| google-play-gift-card | 50 EUR gift card | 54.68 | 208 | Europe | [Eneba](https://www.eneba.com/us/store/google-play-gift-cards?itm_content=game_marketplace) |
| google-play-gift-card | 100 EUR gift card | 108.13 | 406 | Europe | [Eneba](https://www.eneba.com/us/store/google-play-gift-cards?itm_content=game_marketplace) |
| nintendo-gift-card | 15 EUR eShop card | 15.68 | 64 | Europe | [Eneba](https://www.eneba.com/latam/store/all?af_id=raul_andres&text=nintendo+eshop+card) |
| nintendo-gift-card | 25 EUR eShop card | 24.57 | 96 | Europe | [Eneba](https://www.eneba.com/latam/store/all?af_id=raul_andres&text=nintendo+eshop+card) |
| nintendo-gift-card | 50 EUR eShop card | 47.26 | 180 | Europe | [Eneba](https://www.eneba.com/latam/store/all?af_id=raul_andres&text=nintendo+eshop+card) |
| nintendo-gift-card | 75 EUR eShop card | 74.21 | 280 | Europe | [Eneba](https://www.eneba.com/latam/store/all?af_id=raul_andres&text=nintendo+eshop+card) |
| nintendo-gift-card | 100 EUR eShop card | 92.56 | 348 | Europe | [Eneba](https://www.eneba.com/latam/store/all?af_id=raul_andres&text=nintendo+eshop+card) |
| riot-points | 5 EUR - Europe server | 5.19 | 25 | Europe | [Eneba](https://www.eneba.com/gb/collection/riot-games-products) |
| riot-points | 10 EUR - Europe server | 10.62 | 45 | Europe | [Eneba](https://www.eneba.com/gb/collection/riot-games-products) |
| riot-points | 25 EUR - EU West server | 26.77 | 105 | Europe | [Eneba](https://www.eneba.com/gb/collection/riot-games-products) |
| riot-points | 50 EUR - EU West server | 56.18 | 213 | Europe | [Eneba](https://www.eneba.com/gb/collection/riot-games-products) |
| gemini | Gemini Pro - 3 months TRIAL | 3.84 | 20 | Global | [Eneba](https://www.eneba.com/us/store/all?currency=USD&text=Gemini) |
| steam-gift-cards | 30 TWD wallet card | 1.24 | 10 | Global | [Eneba](https://www.eneba.com/us/store/gift-cards-global) |
| steam-gift-cards | 60 SGD wallet card | 59.11 | 224 | Global | [Eneba](https://www.eneba.com/us/store/gift-cards-global) |
| steam-gift-cards | 100 SGD wallet card | 98.59 | 370 | Global | [Eneba](https://www.eneba.com/us/store/gift-cards-global) |
| playstation | 10 EUR wallet - France accounts | 10.97 | 46 | France | [Eneba](https://www.eneba.com/store/psn-gift-cards) |
| playstation | 60 EUR wallet - France accounts | 65.88 | 249 | France | [Eneba](https://www.eneba.com/store/psn-gift-cards) |
| playstation | 100 EUR wallet - France accounts | 111.23 | 417 | France | [Eneba](https://www.eneba.com/store/psn-gift-cards) |
| apple-gift-card | 10 EUR gift card - Spain accounts | 11.28 | 47 | Spain | [Eneba](https://www.eneba.com/us/store/apple-black-friday) |
| apple-gift-card | 25 EUR gift card - Spain accounts | 28.22 | 110 | Spain | [Eneba](https://www.eneba.com/us/store/apple-black-friday) |
| apple-gift-card | 50 EUR gift card - Spain accounts | 57.76 | 219 | Spain | [Eneba](https://www.eneba.com/us/store/apple-black-friday) |
| amazon-gift-card | 10 EUR gift card - Amazon Spain | 11.39 | 48 | Spain | [Eneba](https://www.eneba.com/en-ph/collection/kh-ngkhwaywankhristmaas-khnhaakh-ngkhwaywankhristmaasaihaekthukkhn) |
| amazon-gift-card | 25 EUR gift card - Amazon Spain | 30.41 | 118 | Spain | [Eneba](https://www.eneba.com/en-ph/collection/kh-ngkhwaywankhristmaas-khnhaakh-ngkhwaywankhristmaasaihaekthukkhn) |

## Purchase costs still required

- **fc-mobile**: Listings found for Saudi Arabia/Malaysia/Thailand; no eligible Global/Europe offer.
- **call-of-duty-mobile**: Global 80 CP and 420 CP listings sold out.
- **genshin-impact**: No verified Global/Europe package price; other-region top-ups excluded.
- **honkai-star-rail**: No verified Global/Europe package price.
- **brawl-stars**: Old Global top-up page currently returns 404 in a live browser.
- **clash-of-clans**: No verified Global/Europe package price.
- **clash-royale**: No verified Global/Europe package price.
- **valorant-vp**: Global/Europe 475 VP pages found, but no purchase price.
- **efootball**: Xbox Global coin pages found, but no purchase price.
- **chess-premium**: No matching Eneba offer found.
- **spotify-premium**: Priced offers found for Brazil/US/other countries; no eligible Global/Europe offer.
- **chatgpt**: Global listings sold out; no USD purchase offer.
- **claude**: No matching purchasable Eneba subscription found.
- **canva**: Pro 1 Year Global listing has no purchase price / sold out.
- **notion**: Plus / Business 3 Months Global listing sold out.
- **capcut**: Pro Team, Pro Account and Europe Standard offers sold out.
- **youtube-premium**: Global subscriptions sold out; priced trial results are other regions.
- **discord-nitro**: No purchasable Global/Europe subscription price found.
