# Rafti falas: kush është brenda çdo libri
Lista e plotë e raftit të zgjedhur (`src/kontrata/rafti.ts`): kush e shkroi çdo libër, kush e përktheu, kush tjetër ka fjalë ose vizatime brenda skedarit, dhe kur ka vdekur. Kontrolluar më 22 dhjetor 2026.

## Rregulli
- Një libër hyn vetëm kur **çdo njeri që ka fjalë të gjata ose vizatime brenda skedarit** ka vdekur para më shumë se 70 vjetësh: autori, përkthyesi, ai që shkroi hyrjen ose shënimet. Afati është ai i ligjit shqiptar 35/2016 [D neni 41, lexuar përmes një përmbledhjeje të WIPO Lex, jo fjalë për fjalë]: jeta plus 70 vjet, e numëruar nga 1 janari i vitit pas vdekjes. Në vitin 2026 kalon kush ka vdekur **deri më 1955**. Për veprat pa emër 70 vjet numërohen nga botimi.
- Përkthimi ka të drejtat e veta, prandaj një libër i lashtë me përkthim të ri nuk hyn.
- "Domen publik" te Gutenberg është sipas SHBA-së dhe nuk mjafton. As katalogu nuk mjafton: hyrjet dhe shtesat e reja duken vetëm kur hapet skedari.
- Një libër i dyshimtë mbetet jashtë dhe shkruhet te "Lënë jashtë".
- Çdo libër i ri hyn në të dyja vendet: te `rafti.ts` dhe këtu. Testi `__tests__/rafti-lista.test.ts` i mban bashkë.

## Si lexohet tabela
"v." do të thotë viti i vdekjes; emri çon te burimi i vitit. "Pa emër (botuar …)" do të thotë se skedari nuk e thotë emrin dhe vlen viti i botimit. Emrat e atyre që kanë vetëm një citim të shkurtër nuk janë shënuar. Titulli çon te faqja nga vjen libri.

## Lista

### Në shqip
| Çelësi | Libri | Autori | Përkthyesi dhe të tjerët brenda skedarit | Shënim |
|---|---|---|---|---|
| `wikisource:mul:Bagëti e Bujqësija` | [Bagëti e Bujqësija](https://wikisource.org/wiki/Bagëti_e_Bujqësija) | [Naim Frashëri](https://en.wikipedia.org/wiki/Naim_Frash%C3%ABri) (v. 1900) | askush | Teksti i plotë. |
| `wikisource:mul:Parajsa` | [Parajsa](https://wikisource.org/wiki/Parajsa) | [Naim Frashëri](https://en.wikipedia.org/wiki/Naim_Frash%C3%ABri) (v. 1900) | askush | Teksti i plotë. |
| `wikisource:mul:Fjalët e Qiririt` | [Fjalët e Qiririt](https://wikisource.org/wiki/Fjalët_e_Qiririt) | [Naim Frashëri](https://en.wikipedia.org/wiki/Naim_Frash%C3%ABri) (v. 1900) | askush | Një vjershë e vetme, jo një përmbledhje. |
| `wikisource:mul:Historia e Skënderbeut` | [Historia e Skënderbeut](https://wikisource.org/wiki/Historia_e_Skënderbeut) | [Naim Frashëri](https://en.wikipedia.org/wiki/Naim_Frash%C3%ABri) (v. 1900) | askush | I paplotë te burimi: vetëm këngët I–V, dhe e pesta ndalet në mes. Përshkrimi te rafti e thotë. |

### Mendja e qetë
| Çelësi | Libri | Autori | Përkthyesi dhe të tjerët brenda skedarit | Shënim |
|---|---|---|---|---|
| `gutenberg:2680` | [Meditations](https://www.gutenberg.org/ebooks/2680) | [Marcus Aurelius](https://plato.stanford.edu/archives/spr2014/entries/marcus-aurelius) (v. 180) | përkthimi: [Meric Casaubon](https://onlinebooks.library.upenn.edu/webbin/who/Casaubon%2c%20Meric%2c%201599%2d1671) (v. 1671); hyrja, shtojca dhe fjalorthi: [W. H. D. Rouse](https://onlinebooks.library.upenn.edu/webbin/who/Rouse%2c%20W%2e%20H%2e%20D%2e%20%28William%20Henry%20Denham%29%2c%201863%2d1950) (v. 1950) | Skedari nuk e thotë emrin e Rouse. Hyrja u njoh nga botimi i vjetër Everyman; shënimet i merren atij [S]. |
| `gutenberg:10661` | [Discourses (Selection) and Encheiridion](https://www.gutenberg.org/ebooks/10661) | [Epiktet](https://iep.utm.edu/epictetu/) (v. 135) | përkthimi dhe jeta: [George Long](https://onlinebooks.library.upenn.edu/webbin/who/Long%2c%20George%2c%201800%2d1879) (v. 1879) | Zëvendëson 45109. |
| `gutenberg:64576` | [Minor Dialogues](https://www.gutenberg.org/ebooks/64576) | Seneka (v. 65) | përkthimi: [Aubrey Stewart](https://onlinebooks.library.upenn.edu/webbin/who/Stewart%2c%20Aubrey%2c%201844%2d1918) (v. 1918); dy shënime: [J. E. B. Mayor](https://archives.trin.cam.ac.uk/index.php/mayor-john-eyton-bickersteth-1825-1910-classical-scholar-and-church-of-england-clergyman) (v. 1910) |  |
| `gutenberg:216` | [The Tao Teh King](https://www.gutenberg.org/ebooks/216) | Lao Tzu (lashtësi) | përkthimi: [James Legge](https://www.bu.edu/missiology/missionary-biography/l-m/legge-james-1815-1897) (v. 1897) |  |
| `gutenberg:2017` | [The Dhammapada](https://www.gutenberg.org/ebooks/2017) | tekst budist (lashtësi) | përkthimi: [F. Max Müller](https://en.wikipedia.org/wiki/Max_M%C3%BCller) (v. 1900) |  |
| `gutenberg:4507` | [As a Man Thinketh](https://www.gutenberg.org/ebooks/4507) | [James Allen](https://encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/allen-james-1864-1912) (v. 1912) | një vjershë: [Ella Wheeler Wilcox](https://www.poemhunter.com/ella-wheeler-wilcox) (v. 1919); një paragraf: [Stanton Davis Kirkham](https://onlinebooks.library.upenn.edu/webbin/who/Kirkham%2c%20Stanton%20Davis%2c%201868%2d1944) (v. 1944) |  |
| `gutenberg:75333` | [On Dreams](https://www.gutenberg.org/ebooks/75333) | [Sigmund Freud](https://www.english-heritage.org.uk/visit/blue-plaques/sigmund-freud/) (v. 1939) | përkthimi: [M. D. Eder](https://www.encyclopedia.com/psychology/dictionaries-thesauruses-pictures-and-press-releases/eder-david-montague-1866-1936) (v. 1936); hyrja: [W. Leslie Mackenzie](https://en.wikipedia.org/wiki/William_Leslie_Mackenzie) (v. 1935) | Botimi i vitit 1914. U mor në vend të 15489. |
| `gutenberg:58585` | [The Prophet](https://www.gutenberg.org/ebooks/58585) | [Kahlil Gibran](https://www.poetryfoundation.org/poets/kahlil-gibran) (v. 1931) | vizatimet janë të autorit | Mbështetësja e tij Mary Haskell (vdiq më 1964) ia ndreqi anglishten para botimit [[D] Poetry Foundation](https://www.poetryfoundation.org/poets/kahlil-gibran). Libri mban vetëm emrin e Gibranit, prandaj u quajt i pastër [S]. |

### Koha dhe puna
| Çelësi | Libri | Autori | Përkthyesi dhe të tjerët brenda skedarit | Shënim |
|---|---|---|---|---|
| `gutenberg:2274` | [How to Live on 24 Hours a Day](https://www.gutenberg.org/ebooks/2274) | [Arnold Bennett](https://snaccooperative.org/view/61768132) (v. 1931) | askush |  |
| `gutenberg:36338` | [Memoirs of Benjamin Franklin, Volume 1](https://www.gutenberg.org/ebooks/36338) | [Benjamin Franklin](https://www.history.com/this-day-in-history/april-17/benjamin-franklin-dies) (v. 1790) | dy letra: [Abel James](https://snaccooperative.org/view/69500500) (v. 1790), [Benjamin Vaughan](https://snaccooperative.org/view/31404916) (v. 1835); vazhdimi nga dr. Stuber dhe fjala e botuesit (botuar 1839) | Zëvendëson 148. |
| `gutenberg:935` | [Self-Help](https://www.gutenberg.org/ebooks/935) | [Samuel Smiles](https://collection.sciencemuseumgroup.org.uk/people/ap25074/smiles-samuel) (v. 1904) | askush |  |
| `gutenberg:37423` | [How We Think](https://www.gutenberg.org/ebooks/37423) | [John Dewey](https://iep.utm.edu/d/dewey.htm) (v. 1952) | tri detyra studentësh te kapitulli VI, pa emër (botuar 1910) | Për veprat pa emër numërohen 70 vjet nga botimi. |
| `gutenberg:16287` | [Talks to Teachers on Psychology](https://www.gutenberg.org/ebooks/16287) | [William James](https://www.encyclopedia.com/social-sciences/applied-and-social-sciences-magazines/james-william-0) (v. 1910) | pjesë të gjata nga [R. L. Stevenson](https://www.nrscotland.gov.uk/research/learning/hall-of-fame/hall-of-fame-a-z/stevenson-robert-louis) (v. 1894), [W. H. Hudson](https://www.encyclopedia.com/humanities/encyclopedias-almanacs-transcripts-and-maps/hudson-william-henry-1841-1922) (v. 1922), [W. A. Wyckoff](https://www.burialmap.com/memorial/walter-augustus-wyckoff-1865-1908) (v. 1908) dhe [Josiah Royce](https://iep.utm.edu/roycejos/) (v. 1916) |  |
| `gutenberg:2944` | [Essays — First Series](https://www.gutenberg.org/ebooks/2944) | [Ralph Waldo Emerson](https://concordlibrary.org/special-collections/emerson-celebration/Em_Con_78) (v. 1882) | askush |  |
| `gutenberg:205` | [Walden](https://www.gutenberg.org/ebooks/205) | [Henry David Thoreau](https://walden.org/thoreau/a-brief-chronology) (v. 1862) | askush |  |

### Trupi dhe pushimi
| Çelësi | Libri | Autori | Përkthyesi dhe të tjerët brenda skedarit | Shënim |
|---|---|---|---|---|
| `gutenberg:1022` | [Walking](https://www.gutenberg.org/ebooks/1022) | [Henry David Thoreau](https://www.walden.org/thoreau/obituaries/) (v. 1862) | askush |  |
| `gutenberg:4337` | [Power Through Repose](https://www.gutenberg.org/ebooks/4337) | [Annie Payson Call](https://viaf.org/viaf/73119501) (v. 1940) | askush | Përshkrimi thotë "jo këshillë mjekësore". |
| `gutenberg:30660` | [Discourses on a Sober and Temperate Life](https://www.gutenberg.org/ebooks/30660) | Luigi Cornaro (v. 1566) | përkthimi, parathënia dhe shënimet, pa emër (botuar 1779) | Përshkrimi thotë "jo këshillë mjekësore". |

### Njerëzit afër
| Çelësi | Libri | Autori | Përkthyesi dhe të tjerët brenda skedarit | Shënim |
|---|---|---|---|---|
| `gutenberg:908` | [Parents and Children](https://www.gutenberg.org/ebooks/908) | [George Bernard Shaw](https://encyclopedia.com/arts/culture-magazines/shaw-george-bernard-26-july-1856-2-november-1950) (v. 1950) | askush |  |
| `gutenberg:2808` | [On Friendship and Old Age](https://www.gutenberg.org/ebooks/2808) | Ciceroni (v. 43 p.e.s.) | përkthimi: [E. S. Shuckburgh](https://viaf.org/viaf/37839620/) (v. 1906); hyrja: [W. A. Neilson](https://snaccooperative.org/view/25680249) (v. 1946), te botimi i [C. W. Eliot](https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/charles-william-eliot) (v. 1926) | Hyrja është pa emër te skedari; Neilson i shkroi hyrjet e asaj serie. |
| `gutenberg:65638` | [The Principles of the Art of Conversation](https://www.gutenberg.org/ebooks/65638) | [J. P. Mahaffy](https://en.wikipedia.org/wiki/John_Pentland_Mahaffy) (v. 1919) | askush | Botimi i vitit 1887. U mor në vend të 16317. |
| `gutenberg:10731` | [The Art of Controversy](https://www.gutenberg.org/ebooks/10731) | [Arthur Schopenhauer](https://onlinebooks.library.upenn.edu/webbin/who/Schopenhauer%2c%20Arthur%2c%201788%2d1860) (v. 1860) | përkthimi dhe parathënia: [T. Bailey Saunders](https://onlinebooks.library.upenn.edu/webbin/who/Saunders%2c%20T%2e%20Bailey%20%28Thomas%20Bailey%29%2c%201860%2d1928) (v. 1928) |  |

### Paraja dhe tregtia
| Çelësi | Libri | Autori | Përkthyesi dhe të tjerët brenda skedarit | Shënim |
|---|---|---|---|---|
| `gutenberg:43855` | [The Way to Wealth](https://www.gutenberg.org/ebooks/43855) | [Benjamin Franklin](https://www.history.com/this-day-in-history/april-17/benjamin-franklin-dies) (v. 1790) | hyrja dhe gravurat, pa emër (botuar 1810) |  |
| `gutenberg:636` | [Extraordinary Popular Delusions, Volume 1](https://www.gutenberg.org/ebooks/636) | [Charles Mackay](https://onlinebooks.library.upenn.edu/webbin/who/Mackay%2c%20Charles%2c%201814%2d1889) (v. 1889) | askush |  |
| `gutenberg:60979` | [Reminiscences of a Stock Operator](https://www.gutenberg.org/ebooks/60979) | [Edwin Lefèvre](https://en.wikipedia.org/wiki/Edwin_Lef%C3%A8vre) (v. 1943) | askush | Skedari vjen nga një ribotim i vitit 1964, por teksti është ai i vitit 1923. Faqja e parë përmend një hyrje të Benton W. Davis, e cila nuk është brenda. Nga ribotimi mbetet vetëm shenja e botuesit, tri shkronja në një trekëndësh. |
| `gutenberg:34258` | [Acres of Diamonds](https://www.gutenberg.org/ebooks/34258) | [Russell H. Conwell](https://onlinebooks.library.upenn.edu/webbin/who/Conwell%2c%20Russell%20H%2e%2c%201843%2d1925) (v. 1925) | vlerësimi në krye: [John Wanamaker](https://www.pbs.org/wgbh/theymadeamerica/whomade/wanamaker_hi.html) (v. 1922); dy vizatime, pa emër (botuar 1915) |  |
| `gutenberg:8581` | [The Art of Money Getting](https://www.gutenberg.org/ebooks/8581) | [P. T. Barnum](https://www.battlefields.org/learn/biographies/pt-barnum) (v. 1891) | askush |  |
| `gutenberg:29562` | [The Clock that Had no Hands](https://www.gutenberg.org/ebooks/29562) | [Herbert Kaufman](https://viaf.org/viaf/17104444) (v. 1947) | askush |  |
| `gutenberg:6435` | [The Principles of Scientific Management](https://www.gutenberg.org/ebooks/6435) | [Frederick Winslow Taylor](https://archives.lib.purdue.edu/agents/people/74) (v. 1915) | askush |  |

### Pushteti dhe qyteti
| Çelësi | Libri | Autori | Përkthyesi dhe të tjerët brenda skedarit | Shënim |
|---|---|---|---|---|
| `gutenberg:1232` | [The Prince](https://www.gutenberg.org/ebooks/1232) | [Niccolò Machiavelli](https://www.sparknotes.com/philosophy/prince/context/) (v. 1527) | përkthimi dhe hyrja: [W. K. Marriott](https://viaf.org/viaf/49517800) (v. 1927); katër rreshta jetëshkrim, pa emër (botuar 1938) |  |
| `gutenberg:44024` | [The Book of War](https://www.gutenberg.org/ebooks/44024) | Sun Tzu, Wu Tzu (lashtësi) | përkthimi, hyrja dhe shënimet: [E. F. Calthrop](https://admin.cwgc.org/find-records/find-war-dead/casualty-details/98618/everard-ferguson-calthrop) (v. 1915); stolia e kopertinës, pa emër (botuar 1908) |  |
| `gutenberg:1497` | [The Republic](https://www.gutenberg.org/ebooks/1497) | Platoni (v. 347 p.e.s.) | përkthimi dhe hyrja: [Benjamin Jowett](https://www.oxfordhistory.org.uk/stsepulchre/burials/jowett_benjamin.html) (v. 1893) |  |

### Shqipëria dhe bota
| Çelësi | Libri | Autori | Përkthyesi dhe të tjerët brenda skedarit | Shënim |
|---|---|---|---|---|
| `gutenberg:19669` | [Twenty Years of Balkan Tangle](https://www.gutenberg.org/ebooks/19669) | [Edith Durham](https://www.encyclopedia.com/women/dictionaries-thesauruses-pictures-and-press-releases/durham-mary-edith-1863-1944) (v. 1944) | një letër e një dragomani në Manastir, pa emër (botuar 1920) |  |
| `gutenberg:39684` | [Albania: A Narrative of Recent Travel](https://www.gutenberg.org/ebooks/39684) | [E. F. Knight](https://onlinebooks.library.upenn.edu/webbin/who/Knight%2c%20E%2e%20F%2e%20%28Edward%20Frederick%29%2c%201852%2d1925) (v. 1925) | tetë gravura, pa emër (botuar 1880) |  |
| `gutenberg:3704` | [The Voyage of the Beagle](https://www.gutenberg.org/ebooks/3704) | [Charles Darwin](https://adb.anu.edu.au/biography/darwin-charles-robert-1957) (v. 1882) | vizatimet: [R. T. Pritchett](https://en.wikipedia.org/wiki/Robert_Taylor_Pritchett) (v. 1907); parathënia e botuesit John Murray (botuar 1889) | Botimi me vizatime i vitit 1890. U mor në vend të 944. |

## Lënë jashtë
| Numri | Libri | Pse |
|---|---|---|
| 45109 | The Enchiridion | Ishte në raft deri te 1.5.0. Përkthimi është i lirë, por skedari ka një hyrje të Albert Salomon (vdiq më 1966) dhe "Copyright 1948": i lirë nga viti 2037. Vendin e zuri 10661. |
| 148 | The Autobiography of Benjamin Franklin | Ishte në raft deri te 1.5.0. Libri është i lirë, por kush e përgatiti skedarin i shtoi në fund citime të reja, njëri nga Labaree (vdiq më 1980) dhe Ketcham (vdiq më 2017). Vendin e zuri 36338, i botuar më 1839. |
| 15489 | Dream Psychology (Freud) | Kapitulli V ka rreth 335 fjalë të Ernest Jones (vdiq më 1958). Vendin e zuri 75333. |
| 16317 | The Art of Public Speaking (Carnegie, Esenwein) | Autorët kalojnë, por kapitulli XXIII riboton një debat ku njëri folës vdiq më 1957 dhe një tjetër më 1978, dhe disa pjesë kanë përkthyes të panjohur. |
| 944 | The Voyage of the Beagle, botim tjetër | Teksti kalon, por vizatimet janë kopje të mëvonshme dhe skedari nuk thotë kush i bëri. Vendin e zuri 3704. |
| 2500 | Siddhartha | Hermann Hesse vdiq më 1962. |
| 132, 17405 | The Art of War, përkthimi i Giles | Lionel Giles vdiq më 1958. Në raft është 44024, me përkthim tjetër. |
| 18269 | Pascal's Pensées | Hyrja është e T. S. Eliot (vdiq më 1965). |
| 39863 | The Montessori Method | Viti i vdekjes së përkthyeses nuk u gjet; një parathënës vdiq më 1960. |
| 29635 | Dr. Montessori's Own Handbook | Skedari nuk e thotë përkthyesin. |
| 59176 | Selling Things | Viti i vdekjes së bashkautorit nuk u gjet. |
| 35461 | A Short History of the World (Wells) | Shumë fotografi nga njerëz të tjerë. |
| 17976 | Autobiography of Andrew Carnegie | 32 pamje, të pakontrolluara. |

Nga Wikisource në shqip mbetën jashtë: "Këngët e Milosaos" e De Radës (teksti duket i përshtatur nga një dorë pa emër), "Rubairat" (përktheu Noli, vdiq më 1965), dhe tekste ku mungon një pjesë: "Kanuni i Lekë Dukagjinit", "Lahuta e Malcís", dy veprat e Çajupit. Gutenberg nuk ka asnjë libër në shqip.

## Çfarë u provua dhe çfarë jo
- Të 35 skedarët e Gutenberg u shkarkuan nga adresa që përdor aplikacioni dhe u kërkuan nga brenda për emra të tjerë; të 35 u shkarkuan edhe në versionin e shfletuesit, me skedarët e vërtetë.
- Emrat dhe vitet u kontrolluan dy herë, e dyta nga agjentë të pavarur që i lexuan skedarët nga e para. Për katër botimet që hynë pas tij (36338, 75333, 65638, 3704) u lexuan skedarët dhe vitet e njerëzve që nuk ishin kontrolluar.
- Nuk u provua: shkarkimi i EPUB-it nga Wikisource (rrjeti i këtij mjedisi nuk e lejon; u lexuan faqet), kërkimi i lirë te Gutendex (nuk u përgjigj në tri prova) dhe telefoni.
- Ky është një kontroll i kujdesshëm, jo mendim juristi.
