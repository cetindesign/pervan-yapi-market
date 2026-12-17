/* 1. HERO STAGE SLIDER & TRANSPARENT HEADER OBSERVER */
(function() {
  var stage = document.getElementById("pvStageHero");
  var header = document.getElementById("pvTransparentHeader") || document.querySelector("header");

  if (header) {
    function checkHeaderSolid() {
      var scrollY = window.pageYOffset || document.documentElement.scrollTop;
      if (scrollY > 120) {
        header.classList.add("header--solid");
      } else {
        header.classList.remove("header--solid");
      }
    }
    window.addEventListener("scroll", checkHeaderSolid, { passive: true });
    checkHeaderSolid();
  }

  if (!stage) return;
  var track = document.getElementById("pvStageTrack");
  if (!track) return;

  var slides = stage.querySelectorAll(".pv-stage-slide");
  var prevBtn = document.getElementById("pvStagePrev");
  var nextBtn = document.getElementById("pvStageNext");
  var currentIndex = 0;
  var totalSlides = slides.length;
  var autoPlayTimer = null;

  function syncActiveState(index) {
    if (index < 0) index = 0;
    if (index >= totalSlides) index = totalSlides - 1;
    currentIndex = index;

    slides.forEach(function(slide, idx) {
      slide.classList.toggle("active", idx === index);
    });

    var barWidth = 140 / totalSlides;
    var translateX = index * barWidth;
    stage.querySelectorAll(".pv-stage-progress-bar").forEach(function(bar) {
      bar.style.width = barWidth + "px";
      bar.style.transform = "translateX(" + translateX + "px)";
    });
  }

  function goToSlide(index, smooth) {
    if (index < 0) index = totalSlides - 1;
    if (index >= totalSlides) index = 0;
    currentIndex = index;

    var slideWidth = track.clientWidth;
    var targetLeft = index * slideWidth;

    track.scrollTo({
      left: targetLeft,
      behavior: smooth !== false ? "smooth" : "auto"
    });

    syncActiveState(index);
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", function() {
      stopAutoPlay();
      goToSlide(currentIndex - 1);
      startAutoPlay();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", function() {
      stopAutoPlay();
      goToSlide(currentIndex + 1);
      startAutoPlay();
    });
  }

  function startAutoPlay() {
    stopAutoPlay();
    autoPlayTimer = setInterval(function() {
      goToSlide(currentIndex + 1);
    }, 6000);
  }

  function stopAutoPlay() {
    if (autoPlayTimer) clearInterval(autoPlayTimer);
  }

  stage.addEventListener("mouseenter", stopAutoPlay);
  stage.addEventListener("mouseleave", startAutoPlay);
  stage.addEventListener("touchstart", stopAutoPlay, { passive: true });

  syncActiveState(0);
  startAutoPlay();
})();

/* 2. OPEN BRAND LANDING JUMP NAV, OPTIONAL FILTERS & SPOTLIGHT SEARCH */
(function() {
  var ISONEM_PRODUCTS_DATA = [
  {
    "id": "isonem-sb",
    "name": "ISONEM SB",
    "badge": "Teras & Çatı",
    "tag": "Mineral Dolgulu Membran",
    "deptId": "isonemWaterproofing",
    "category": "surme-membran",
    "thumb": "assets/isonem-official/isonem-sb.png",
    "desc": "Özel mineral dolgu ve akrilik polimerle güçlendirilmiş, üzerinde yaya trafiğine uygun, UV ve aşınma dirençli tek bileşenli sıvı su yalıtım kaplaması.",
    "meta": [
      "5 / 10 / 18 kg PP Kova",
      "1 kg/m² (2 Kat)",
      "W3 Sınıfı Su Geçirimsiz"
    ]
  },
  {
    "id": "isonem-ms-polia",
    "name": "ISONEM MS POLIA",
    "badge": "UV Dayanımlı",
    "tag": "Likit Polimer Membran",
    "deptId": "isonemWaterproofing",
    "category": "surme-membran",
    "thumb": "assets/isonem-official/isonem-ms-polia.png",
    "desc": "Yüksek elastikiyete ve UV direncine sahip, eski bitümlü membranlar ve shingle çatılar dahil geniş yüzey uyumluluğu sunan tek bileşenli su bazlı likit polimer yalıtım kaplaması.",
    "meta": [
      "5 / 10 / 18 kg PE Kova",
      "0,8 - 1,0 kg/m² (2 Kat)",
      "Yüksek UV ve Elastikiyet"
    ]
  },
  {
    "id": "isonem-ms-polymer",
    "name": "ISONEM MS POLYMER",
    "badge": "Elastik Kaplama",
    "tag": "Saf Polimer Membran",
    "deptId": "isonemWaterproofing",
    "category": "surme-membran",
    "thumb": "assets/isonem-official/isonem-ms-polymer.png",
    "desc": "Yüksek elastikiyete sahip, parlak ve UV dirençli, su bazlı saf polimer esaslı tek bileşenli su yalıtım kaplaması.",
    "meta": [
      "5 / 10 / 18 kg Kova",
      "0,8 - 1,0 kg/m² (Renkli)",
      "Sınıf W3 · %300+ Esneklik"
    ]
  },
  {
    "id": "isonem-m-36",
    "name": "ISONEM M 36",
    "badge": "40-50 Sn Priz",
    "tag": "Şok Su Tıkacı",
    "deptId": "isonemWaterproofing",
    "category": "cimentolu-harclar",
    "thumb": "assets/isonem-official/isonem-m-36.png",
    "desc": "Su ile temas ettiğinde 40-50 saniye içinde priz alarak basınçlı aktif su sızıntılarını ve deliklerden gelen akıntıları anında durduran, klorür içermeyen çimento esaslı şok tıkama harcı.",
    "meta": [
      "5 / 10 / 18 kg PE Kova",
      "40-50 Sn Şok Priz",
      "Klorürsüz · R1 (≥ 10 MPa)"
    ]
  },
  {
    "id": "isonem-a4",
    "name": "ISONEM A4",
    "badge": "Dilatasyon Uyumu",
    "tag": "Elastik Mastik",
    "deptId": "isonemWaterproofing",
    "category": "tamir-katki",
    "thumb": "assets/isonem-official/isonem-a4.png",
    "desc": "Yüksek dolgu ve çatlak köprüleme kabiliyetine sahip, UV ve dış hava koşullarına dayanıklı, kürlendikten sonra üzeri boyanabilen tek bileşenli su bazlı elastik mastik.",
    "meta": [
      "5 / 10 / 18 kg PP Kova",
      "~30 g/mtül (5×5 mm Derz)",
      "UV Dayanımlı · Boyanabilir"
    ]
  },
  {
    "id": "isonem-ms-80",
    "name": "ISONEM MS 80",
    "badge": "Siloksan Bazlı",
    "tag": "Şeffaf Dış Cephe Emprenyesi",
    "deptId": "isonemWaterproofing",
    "category": "seffaf-emprenye",
    "thumb": "assets/isonem-official/isonem-ms-80.png",
    "desc": "Düşey mineral cephelerde film tabakası oluşturmadan en az 10 mm derine işleyerek doğal dokuyu bozmadan su iticilik sağlayan siloksan bazlı şeffaf cephe emprenyesi.",
    "meta": [
      "3,5 L Teneke Kutu",
      "0,10 - 0,20 L/m²",
      "Şeffaf · ≥ 10 mm Penetrasyon"
    ]
  },
  {
    "id": "isonem-m-35",
    "name": "ISONEM M 35",
    "badge": "Negatif & Pozitif",
    "tag": "Süper Kristalize Harç",
    "deptId": "isonemWaterproofing",
    "category": "cimentolu-harclar",
    "thumb": "assets/isonem-official/isonem-m-35.png",
    "desc": "Betonun içindeki serbest kireçle reaksiyona girerek kılcal boşluklarda kalıcı kristaller oluşturan, hem içten (negatif) hem dıştan (pozitif) su basıncına dayanıklı tek bileşenli çimento esaslı su yalıtım harcı.",
    "meta": [
      "20 kg Kraft Torba",
      "2 - 3 kg/m² (3 Kat)",
      "Negatif & Pozitif · A2-s1,d0"
    ]
  },
  {
    "id": "isonem-ms-20",
    "name": "ISONEM MS 20",
    "badge": "Tuz Kusma Önleyici",
    "tag": "Anti-Nem Kapiler Sıva",
    "deptId": "isonemWaterproofing",
    "category": "tamir-katki",
    "thumb": "assets/isonem-official/isonem-ms-20.png",
    "desc": "%34-40 mikro boşluklu yapısı sayesinde topraktan gelen tuzları bünyesinde hapsedip sıva ve boya kabarmasını önleyen, çimento esaslı hidrofobik anti-nem kapiler sıvası.",
    "meta": [
      "20 kg Kraft Torba",
      "~20 kg/m² (2,5 cm Kalınlık)",
      "%34-40 Mikro Boşluklu"
    ]
  },
  {
    "id": "isonem-md-28",
    "name": "ISONEM MD 28",
    "badge": "Balkon & Havuz",
    "tag": "2K Tam Elastik Harç",
    "deptId": "isonemWaterproofing",
    "category": "cimentolu-harclar",
    "thumb": "assets/isonem-official/isonem-md-28.png",
    "desc": "Toz ve sıvı hibrit polimerden oluşan, üzerinde yürünebilen, UV ve darbe dirençli, içme suyu depoları ile yüzme havuzlarına uygun 30 kg set çift bileşenli tam elastik su yalıtım malzemesi.",
    "meta": [
      "30 kg Set (20+10 kg)",
      "2 - 3 kg/m² (3 Kat)",
      "İçme Suyuna Uygun · W3"
    ]
  },
  {
    "id": "isonem-bd",
    "name": "ISONEM BD",
    "badge": "Derz & Şap Emprenye",
    "tag": "Şeffaf Zemin İzolasyonu",
    "deptId": "isonemWaterproofing",
    "category": "seffaf-emprenye",
    "thumb": "assets/isonem-official/isonem-bd.png",
    "desc": "Yüzeyde parlak film tabakası oluşturmadan şap, beton ve seramik derz aralarına derinlemesine işleyen, nefes alabilen, UV dayanımlı ve yanmaz su bazlı şeffaf zemin emprenyesi.",
    "meta": [
      "5 L PE Bidon",
      "~200 mL/m² (2 Kat)",
      "Şeffaf · Film Oluşturmaz"
    ]
  },
  {
    "id": "isonem-m-03",
    "name": "ISONEM M 03",
    "badge": "Elyaf Takviyeli R1",
    "tag": "Pah & Tamir Harcı",
    "deptId": "isonemWaterproofing",
    "category": "tamir-katki",
    "thumb": "assets/isonem-official/isonem-m-03.png",
    "desc": "Polimer ve elyaf takviyeli, rötre çatlağı oluşturmayan, su yalıtımı öncesi köşe pahı yapımı ve beton-sıva tamiratları için geliştirilmiş çimento esaslı su geçirimsiz tamir harcı.",
    "meta": [
      "20 kg Kraft Torba",
      "~20 kg/m² (1 cm) / 2 kg/L",
      "Elyaf Katkılı · R1 (≥ 10 MPa)"
    ]
  },
  {
    "id": "isonem-d-10-latex",
    "name": "ISONEM D 10 LATEX",
    "badge": "Aderans Artırıcı",
    "tag": "Lateks Harç Katkısı",
    "deptId": "isonemWaterproofing",
    "category": "tamir-katki",
    "thumb": "assets/isonem-official/isonem-d-10-latex.png",
    "desc": "Çimento esaslı sıva, şap ve tamir harçlarına elastikiyet ile su geçirimsizlik kazandıran, ayrıca eski ve yeni beton arasında güçlü aderans köprüsü oluşturan su bazlı akrilik lateks sıvısı.",
    "meta": [
      "5 / 10 / 20 L PE Bidon",
      "~200 g/m² (Astar)",
      "Sınıf W3 · Akrilik Lateks"
    ]
  },
  {
    "id": "isonem-be-89",
    "name": "ISONEM BE 89",
    "badge": "%700 Elastik",
    "tag": "Likit Bitüm Kauçuk",
    "deptId": "isonemWaterproofing",
    "category": "surme-membran",
    "thumb": "assets/isonem-official/isonem-be-89.png",
    "desc": "%700 elastikiyete sahip, bitki köklerinden ve yer altı sularından etkilenmeyen, tek bileşenli su bazlı kauçuk modifiyeli sıvı bitüm su yalıtım membranı.",
    "meta": [
      "5 / 10 / 18 kg Kova",
      "1,0 - 1,5 kg/m² (2-3 Kat)",
      "%700 Elastik · Kök Dayanımlı"
    ]
  },
  {
    "id": "isonem-df-9",
    "name": "ISONEM DF 9",
    "badge": "Islak Hacim",
    "tag": "Elastomerik Sürme Membran",
    "deptId": "isonemWaterproofing",
    "category": "surme-membran",
    "thumb": "assets/isonem-official/isonem-df-9.png",
    "desc": "Banyo, duş, mutfak ve balkonlarda seramik altına doğrudan uygulanabilen, solvent içermeyen, yüksek çatlak köprüleme özellikli tek bileşenli elastomerik akrilik su yalıtım membranı.",
    "meta": [
      "5 / 10 / 18 kg PP Kova",
      "~1 kg/m² (2 Kat)",
      "Seramik Altına Uygun"
    ]
  },
  {
    "id": "isonem-l-seffaf-guc",
    "name": "ISONEM L ŞEFFAF GÜÇ",
    "badge": "Şeffaf Akrilik",
    "tag": "Şeffaf Akrilik Su Yalıtımı",
    "deptId": "isonemWaterproofing",
    "category": "seffaf-emprenye",
    "thumb": "assets/isonem-official/isonem-l-seffaf-guc.png",
    "desc": "Uygulama sırasında süt beyaz görülüp kuruduğunda tamamen şeffaf ve parlak koruyucu tabakaya dönüşen, UV dirençli, tek bileşenli su bazlı saf akrilik su yalıtım malzemesi.",
    "meta": [
      "1 L PP Kova",
      "~0,2 kg/m² (2 Kat)",
      "Kuruyunca Tam Şeffaf · W3"
    ]
  },
  {
    "id": "isonem-liquid-glass",
    "name": "ISONEM LIQUID GLASS",
    "badge": "2K Sıvı Cam",
    "tag": "Çift Bileşenli Şeffaf Sıvı Cam",
    "deptId": "isonemFloor",
    "category": "sivi-cam",
    "thumb": "assets/isonem-official/isonem-liquid-glass.png",
    "desc": "Fayans, seramik, mermer, granit, cam ve ahşap gibi parlak veya emici yüzeyleri sökmeden doğrudan kaplayan, UV dirençli, sararmayan çift bileşenli şeffaf sıvı cam yalıtım ve koruma sistemi.",
    "meta": [
      "2 kg / 4 kg Set (A+B)",
      "75-100 g/m² (Tek Kat)",
      "Şeffaf · UV Sararmaz · Bfl-s1"
    ]
  },
  {
    "id": "isonem-floor-2k",
    "name": "ISONEM FLOOR 2K",
    "badge": "%100 Solventsiz",
    "tag": "2K Epoksi Zemin",
    "deptId": "isonemFloor",
    "category": "epoksi-kaplama",
    "thumb": "assets/isonem-official/isonem-floor-2k.png",
    "desc": "Solventsiz %100 katı maddeli epoksi reçine esaslı, kimyasal ve mekanik aşınma direnci yüksek, ağır yaya ve araç trafiğine uygun çift bileşenli iç mekan zemin kaplaması.",
    "meta": [
      "2,5 kg / 5 kg Set (A+B)",
      "~1 kg/m² (2 Kat)",
      "%100 Solventsiz · ≥ 2 N/mm²"
    ]
  },
  {
    "id": "isonem-shine-floor",
    "name": "ISONEM SHINE FLOOR",
    "badge": "İç & Dış Zemin",
    "tag": "2K Poliüretan Zemin",
    "deptId": "isonemFloor",
    "category": "epoksi-kaplama",
    "thumb": "assets/isonem-official/isonem-shine-floor.png",
    "desc": "Güneş ışınlarına, aşınmaya ve kimyasallara tam dayanıklı, hem iç hem dış mekanlarda sararma yapmadan eksiz zemin kaplaması ve su yalıtımı sağlayan iki bileşenli poliüretan reçine sistemi.",
    "meta": [
      "2,25 kg / 4,5 kg Set",
      "0,50 - 0,60 kg/m² (2 Kat)",
      "UV Dayanımlı · İç & Dış Mekan"
    ]
  },
  {
    "id": "isonem-liquid-marble",
    "name": "ISONEM LIQUID MARBLE",
    "badge": "İç Mekan Dekoratif",
    "tag": "3D Sıvı Mermer",
    "deptId": "isonemFloor",
    "category": "sivi-cam",
    "thumb": "assets/isonem-official/isonem-liquid-marble.png",
    "desc": "Yansıtmalı ve sedefli pigmentleriyle iç mekan zemin ve tezgahlarda derzsiz mermer efekti oluşturan, kendiliğinden yayılan (self-leveling), solventsiz iki bileşenli dekoratif epoksi kaplama.",
    "meta": [
      "0,5 / 1 / 2,5 / 5 kg Set",
      "0,6 - 1,0 kg/m²",
      "Solventsiz · Sadece İç Mekan"
    ]
  },
  {
    "id": "isonem-ss-soil-hardener",
    "name": "ISONEM SS SOIL HARDENER",
    "badge": "Toprak Stabilizasyon",
    "tag": "Tozumazlık & Sertleştirici",
    "deptId": "isonemFloor",
    "category": "sertlestirici-yol",
    "thumb": "assets/isonem-official/isonem-ss-soil-hardener.png",
    "desc": "Toprak ve agrega tanecikleri arasında suya dayanıklı nanopartiküler bağlar kurarak çamurlaşmayı ve ince toz (PM 10 / PM 2.5) kalkmasını önleyen, su bazlı konsantre ekolojik toprak sertleştirici.",
    "meta": [
      "5 / 10 / 20 L PE Bidon",
      "1:4 - 1:10 Su ile Seyreltme",
      "PM 10 & PM 2.5 Toz Kontrolü"
    ]
  },
  {
    "id": "isonem-street-paint",
    "name": "ISONEM STREET PAINT",
    "badge": "Aşınma Dirençli",
    "tag": "Asfalt & Beton Yol Boyası",
    "deptId": "isonemFloor",
    "category": "sertlestirici-yol",
    "thumb": "assets/isonem-official/isonem-street-paint.png",
    "desc": "Asfalt ve beton zeminlerde yaya ve hafif araç trafiğine, suya ve güneş ışınlarına karşı yüksek aşınma direnci sunan, su bazlı tek bileşenli esnek zemin ve spor sahası boyası.",
    "meta": [
      "5 / 10 / 18 kg PP Kova",
      "~1 kg/m² (2 Kat)",
      "UV & Trafik Dayanımlı"
    ]
  },
  {
    "id": "isonem-jelbeton",
    "name": "ISONEM JELBETON",
    "badge": "1-10 mm Mikro Zemin",
    "tag": "Kendiliğinden Yayılan Mikro Beton",
    "deptId": "isonemFloor",
    "category": "sertlestirici-yol",
    "thumb": "assets/isonem-official/isonem-jelbeton.jpg",
    "desc": "İç ve dış mekanlardaki bozuk veya yenilenmek istenen zeminlere 1-10 mm kalınlıkta kendiliğinden yayılarak teraziye gelen, UV dayanımlı, polimer modifiyeli renkli mikro beton kaplama.",
    "meta": [
      "20 kg Kraft Torba",
      "2 - 4 kg/m² (5-10 m²/Torba)",
      "1-10 mm · 6 Standart Renk"
    ]
  },
  {
    "id": "isonem-be-99",
    "name": "ISONEM BE 99",
    "badge": "%300 Elastik",
    "tag": "Elastomerik Dış Cephe",
    "deptId": "isonemSpecial",
    "category": "rutubet-discephe",
    "thumb": "assets/isonem-official/isonem-be-99.png",
    "desc": "%300 kopma uzamasıyla dış cephelerdeki kılcal çatlakları köprüleyen, su geçirmez fakat nefes alabilen, betonarme donatıları karbonizasyona karşı koruyan elastomerik dış cephe boyası.",
    "meta": [
      "5 / 10 / 18 kg PE Kova",
      "0,8 - 1,0 kg/m² (2 Kat)",
      "%300 Elastik · CO₂ Bariyeri"
    ]
  },
  {
    "id": "isonem-anti-sound-paint",
    "name": "ISONEM ANTI SOUND PAINT",
    "badge": "4,85 dB Ses Azaltım",
    "tag": "Akustik Ses Boyası",
    "deptId": "isonemThermal",
    "category": "ses-yangin",
    "thumb": "assets/isonem-official/isonem-anti-sound-paint.png",
    "desc": "Elastomerik reçine esaslı, TS 140-4 testine göre 2 mm kalınlıkta ~4,85 dB'e kadar ses yutumu ve geç tutuşurluk sağlayan su bazlı akustik ses yalıtım boyası.",
    "meta": [
      "5 / 10 / 18 L PP Kova",
      "1 L/m² (1 mm) · 2 L/m² (2 mm)",
      "TS 140-4 · Geç Tutuşur"
    ]
  },
  {
    "id": "isonem-anti-rust-primer",
    "name": "ISONEM ANTI RUST PRIMER",
    "badge": "Pas Önleyici",
    "tag": "Epoksi Antikorozif Astar",
    "deptId": "isonemSpecial",
    "category": "astarlar",
    "thumb": "assets/isonem-official/isonem-anti-rust-primer.png",
    "desc": "Çelik, metal ve beton yüzeyleri korozyona karşı koruyan, yangın boyası ve poliüretan kaplamalar öncesinde yüksek yapışma sağlayan çift bileşenli epoksi antikorozif astar.",
    "meta": [
      "5 kg Set (4,5+0,5 kg)",
      "0,25 - 0,30 kg/m² (15-20 m²)",
      "2K Epoksi · Cfl-s1"
    ]
  },
  {
    "id": "isonem-ep-primer",
    "name": "ISONEM EP PRIMER",
    "badge": "%100 Solventsiz",
    "tag": "2K Epoksi Astar",
    "deptId": "isonemSpecial",
    "category": "astarlar",
    "thumb": "assets/isonem-official/isonem-ep-primer.png",
    "desc": "Betonun kapiler boşluklarına derinlemesine işleyerek mukavemeti artıran, epoksi, poliüretan ve havuz boyaları öncesinde güçlü aderans köprüsü kuran %100 solventsiz iki bileşenli epoksi astar.",
    "meta": [
      "2 kg / 5 kg Set (A+B)",
      "0,25 - 0,40 kg/m²",
      "%100 Solventsiz · Nem Toleranslı"
    ]
  },
  {
    "id": "isonem-anti-fire-paint",
    "name": "ISONEM ANTI FIRE PAINT",
    "badge": "B s1 d0 Yangın Sınıfı",
    "tag": "Alev Geciktirici Boya",
    "deptId": "isonemThermal",
    "category": "ses-yangin",
    "thumb": "assets/isonem-official/isonem-anti-fire-paint.png",
    "desc": "TS EN 13501-1 B s1 d0 yangın sınıfı kriterlerini karşılayan, direkt alev temasında alev geciktirici bariyer oluşturan, su geçirimsiz ve nefes alabilen tek bileşenli su bazlı yangın boyası.",
    "meta": [
      "5 / 10 / 18 kg PE Kova",
      "1 kg ile 2 - 3 m² (2 Kat)",
      "TS EN 13501-1 B s1 d0"
    ]
  },
  {
    "id": "isonem-thermal-paint",
    "name": "ISONEM THERMAL PAINT",
    "badge": "λ 0,023 W/mK",
    "tag": "Isı Yalıtım Boyası",
    "deptId": "isonemThermal",
    "category": "isi-yalitimi",
    "thumb": "assets/isonem-official/isonem-thermal-paint.png",
    "desc": "Vakumlu seramik mikro kürecikler içeren, TSE K 127 standardına uygun (λ = 0,023 W/mK), %40'a kadar enerji tasarrufu sağlayan, nefes alan ve terleme/küflenmeyi önleyen iç-dış cephe ısı yalıtım boyası.",
    "meta": [
      "5 / 10 / 18 L PP Kova",
      "1 L/m² (1 mm) · İç Max 300 mL/m²",
      "TSE K 127 · λ = 0,023 W/mK"
    ]
  },
  {
    "id": "isonem-ms-82",
    "name": "ISONEM MS 82",
    "badge": "Küf & Rutubet Kesici",
    "tag": "Anti-Nem Boyası",
    "deptId": "isonemSpecial",
    "category": "rutubet-discephe",
    "thumb": "assets/isonem-official/isonem-ms-82.png",
    "desc": "Nemli ve rutubetli iç-dış duvarlarda astar gerektirmeden doğrudan uygulanabilen, küf, boya kabarması ve rutubet kusmasını durduran, nefes alabilen polimer modifiyeli sentetik yalıtım boyası.",
    "meta": [
      "1 kg / 5 kg Teneke Kutu",
      "500 - 600 g/m² (2 Kat)",
      "Astar Gerektirmez · Sınıf W3"
    ]
  },
  {
    "id": "isonem-universal-astar",
    "name": "ISONEM UNIVERSAL ASTAR",
    "badge": "1:7 Konsantre",
    "tag": "Üniversal Astar",
    "deptId": "isonemIndustrial",
    "category": "genel-astar",
    "thumb": "assets/isonem-official/isonem-universal-astar.png",
    "desc": "Hacmen 7 katı su ile seyreltilerek son derece yüksek metraj sağlayan, su bazlı boya ve sürme su yalıtım uygulamaları öncesinde yüzeyi güçlendiren tek bileşenli konsantre akrilik astar.",
    "meta": [
      "1 / 5 / 10 / 15 kg Ambalaj",
      "1:7 Seyreltme · 100-200 g/m²",
      "1 kg ile 40 - 80 m²"
    ]
  },
  {
    "id": "isonem-pool",
    "name": "ISONEM POOL",
    "badge": "Klor & UV Dirençli",
    "tag": "2K Havuz Boyası",
    "deptId": "isonemSpecial",
    "category": "havuz-kaplama",
    "thumb": "assets/isonem-official/isonem-pool.png",
    "desc": "Su basıncına, havuz kimyasallarına, klora ve güneş ışınlarına karşı yüksek dayanım gösteren, çatlama ve solma yapmayan iki bileşenli poliüretan reçine esaslı elastik havuz boyası.",
    "meta": [
      "4,5 kg Set (4+0,5 kg)",
      "~1 kg/m² (Min. 4,5 m² / Set)",
      "Klor, Alkali & UV Dirençli"
    ]
  },
  {
    "id": "isonem-pool-transparent",
    "name": "ISONEM POOL TRANSPARENT",
    "badge": "Seramik Üstü Havuz",
    "tag": "2K Şeffaf Havuz Kaplama",
    "deptId": "isonemSpecial",
    "category": "havuz-kaplama",
    "thumb": "assets/isonem-official/isonem-pool-transparent.png",
    "desc": "Seramik, karo veya cam mozaik kaplı yüzme havuzlarını sökmeye gerek kalmadan mevcut desenini koruyarak yalıtan, klor ve UV dirençli çift bileşenli şeffaf modifiye poliüretan kaplama.",
    "meta": [
      "4,5 kg Set (4+0,5 kg)",
      "100 - 200 g/m² (22,5-45 m²)",
      "Seramik Üstü Şeffaf · W3"
    ]
  },
  {
    "id": "isonem-grass-paint",
    "name": "ISONEM GRASS PAINT",
    "badge": "VOC İçermez",
    "tag": "Organik Çim Boyası",
    "deptId": "isonemIndustrial",
    "category": "tarim-peyzaj",
    "thumb": "assets/isonem-official/isonem-grass-paint.png",
    "desc": "Ağır metal ve VOC içermeyen, yağmurdan ve sulamadan etkilenmeden sararmış çim ve peyzaj alanlarına dört mevsim doğal yeşil görünüm kazandıran su bazlı organik çim boyası.",
    "meta": [
      "1 kg Plastik Şişe",
      "100 - 150 g/m² (10-15 m²)",
      "VOC & Ağır Metal İçermez"
    ]
  },
  {
    "id": "isonem-soil-water-trap",
    "name": "ISONEM SOIL WATER TRAP",
    "badge": "600 Kat Su Tutma",
    "tag": "Toprak Su Tutucu Polimer",
    "deptId": "isonemIndustrial",
    "category": "tarim-peyzaj",
    "thumb": "assets/isonem-official/isonem-soil-water-trap.png",
    "desc": "1 gramı kendi hacminin 600 katına kadar su tutarak bitki kök bölgesinde jel rezervuarı oluşturan, toprak altında yaklaşık 4 yıl aktif kalan potasyum tabanlı tarımsal su tutucu polimer.",
    "meta": [
      "1 kg / 5 kg PE Kova",
      "600 Kat Su Tutma Kapasitesi",
      "~4 Yıl Ömür · -60°C Direnç"
    ]
  },
  {
    "id": "isonem-anti-fire-solution",
    "name": "ISONEM ANTI-FIRE SOLUTION",
    "badge": "Alev Almaz Emprenye",
    "tag": "Yanmazlık Solüsyonu",
    "deptId": "isonemThermal",
    "category": "ses-yangin",
    "thumb": "assets/isonem-official/isonem-anti-fire-solution.png",
    "desc": "Ahşap, MDF, kumaş ve kağıt gibi emici malzemeleri moleküler düzeyde kapsülleyip oksijen temasını keserek tam alev almazlık sağlayan, şeffaf ve kokusuz su bazlı yanmazlık solüsyonu.",
    "meta": [
      "1 L / 5 L PE Bidon",
      "Şeffaf · Kokusuz Su Bazlı",
      "Emici Yüzeylerde Alev Almaz"
    ]
  },
  {
    "id": "isonem-anti-molotof",
    "name": "ISONEM ANTI MOLOTOF",
    "badge": "1-5 Sn Aktivasyon",
    "tag": "Atılabilir Yangın Söndürücü",
    "deptId": "isonemThermal",
    "category": "ses-yangin",
    "thumb": "assets/isonem-official/isonem-anti-molotof.png",
    "desc": "Başlangıç aşamasındaki A, B ve C sınıfı yangınlara uzaktan fırlatılarak 1-5 saniyede müdahale eden, CO₂ salınımı ve soğutma etkisiyle alevi boğan, 5 yıl bakım ve dolum gerektirmeyen 850 g su bazlı yangın söndürücü.",
    "meta": [
      "850 g Kırılabilir PE Ünite",
      "8 - 10 m³ Etki Alanı (A Sınıfı)",
      "1-5 Sn Aktivasyon · 5 Yıl Bakımsız"
    ]
  }
];

  var DEPARTMENTS_DATA = [
    { id: "isonemWaterproofing", short: "Su Yalıtımı" },
    { id: "isonemFloor", short: "Zemin & Sıvı Cam" },
    { id: "isonemThermal", short: "Isı & Ses Yalıtımı" },
    { id: "isonemSpecial", short: "Özel Boyalar & Havuz" },
    { id: "isonemIndustrial", short: "Endüstriyel & Tarım" }
  ];

  var navLinksEl = document.getElementById("pvLandingLinks");
  var jumpLinks = document.querySelectorAll("#pvLandingLinks a[data-target]");

  function setActiveJumpLink(targetId) {
    jumpLinks.forEach(function(link) {
      var isMatch = link.getAttribute("data-target") === targetId;
      link.classList.toggle("active", isMatch);
      if (isMatch && navLinksEl && navLinksEl.scrollWidth > navLinksEl.clientWidth) {
        var targetLeft = link.offsetLeft - (navLinksEl.clientWidth - link.offsetWidth) / 2;
        navLinksEl.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
      }
    });
  }

  jumpLinks.forEach(function(link) {
    link.addEventListener("click", function() {
      var targetId = link.getAttribute("data-target");
      if (targetId) setActiveJumpLink(targetId);
    });
  });

  if (typeof IntersectionObserver !== "undefined") {
    var sectionEls = DEPARTMENTS_DATA
      .map(function(d) { return document.getElementById(d.id); })
      .filter(Boolean);

    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          setActiveJumpLink(entry.target.id);
        }
      });
    }, {
      rootMargin: "-140px 0px -60% 0px",
      threshold: 0
    });

    sectionEls.forEach(function(el) { observer.observe(el); });
  }

  /* Local file:// preview helper (zero effect on https://pervanyapi.com) */
  function toLocalHref(href) {
    if (window.location.protocol !== "file:") return href;
    if (!href || href.charAt(0) !== "/" || href.indexOf("//") === 0) return href;
    var hashIdx = href.indexOf("#");
    var hash = hashIdx !== -1 ? href.slice(hashIdx) : "";
    var noHash = hashIdx !== -1 ? href.slice(0, hashIdx) : href;
    var qIdx = noHash.indexOf("?");
    var query = qIdx !== -1 ? noHash.slice(qIdx) : "";
    var p = qIdx !== -1 ? noHash.slice(0, qIdx) : noHash;
    if (p === "/") return "index.html" + query + hash;
    if (/\.[a-z0-9]+$/i.test(p)) return p.slice(1) + query + hash;
    return p.slice(1) + ".html" + query + hash;
  }

  if (window.location.protocol === "file:") {
    document.querySelectorAll("a[href^=\"/\"]").forEach(function(a) {
      a.setAttribute("href", toLocalHref(a.getAttribute("href")));
    });
  }

  /* 3. SPOTLIGHT COMMAND PALETTE (Direct PDP Links) */
  var spotlightBackdrop = document.getElementById("pvSpotlightBackdrop");
  var spotlightTrigger = document.getElementById("pvLandingSearchBtn") || document.getElementById("pvSpotlightTrigger") || document.getElementById("pvSubnavSearchBtn");
  var spotlightCloseBtn = document.getElementById("pvSpotlightCloseBtn");
  var spotlightInput = document.getElementById("pvSpotlightInput");
  var spotlightResults = document.getElementById("pvSpotlightResults");
  var spotlightCount = document.getElementById("pvSpotlightCount");
  var spotlightSelectedIdx = -1;

  function normalizeTr(str) {
    if (!str) return "";
    return str
      .toString()
      .toLowerCase()
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ı/g, "i")
      .replace(/i̇/g, "i")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getProductDomain(deptId) {
    var d = DEPARTMENTS_DATA.find(function(item) { return item.id === deptId; });
    return d ? d.short : "İsonem Yalıtım";
  }

  function openSpotlight() {
    if (!spotlightBackdrop) return;
    spotlightBackdrop.classList.add("open");
    spotlightBackdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (spotlightInput) {
      spotlightInput.value = "";
      renderSpotlightInitial();
      setTimeout(function() { spotlightInput.focus(); }, 60);
    }
  }

  function closeSpotlight() {
    if (!spotlightBackdrop) return;
    spotlightBackdrop.classList.remove("open");
    spotlightBackdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function createSpotlightItemEl(item) {
    var link = document.createElement("a");
    link.className = "pv-spotlight-item";
    link.href = toLocalHref("/urun/" + item.id);
    link.setAttribute("data-id", item.id);
    link.innerHTML = [
      "<div class=\"pv-spotlight-item-main\">",
      "  <div class=\"pv-spotlight-item-badge\">" + (item.badge || "İsonem") + "</div>",
      "  <div class=\"pv-spotlight-item-title\">" + item.name + "</div>",
      "  <div class=\"pv-spotlight-item-desc\">" + (item.desc || "") + "</div>",
      "</div>",
      "<div class=\"pv-spotlight-item-meta\">",
      "  <span class=\"pv-spotlight-tag\">" + getProductDomain(item.deptId) + "</span>",
      "  <svg width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"><path d=\"M5 12h14M12 5l7 7-7 7\"/></svg>",
      "</div>"
    ].join("");
    return link;
  }

  function renderSpotlightInitial() {
    if (!spotlightResults) return;
    spotlightResults.innerHTML = "";
    spotlightSelectedIdx = -1;

    var featured = ISONEM_PRODUCTS_DATA.slice(0, 8);
    var heading = document.createElement("div");
    heading.className = "pv-spotlight-group-title";
    heading.textContent = "Öne Çıkan İsonem Yalıtım Ürünleri";
    spotlightResults.appendChild(heading);

    featured.forEach(function(item) {
      spotlightResults.appendChild(createSpotlightItemEl(item));
    });

    if (spotlightCount) {
      spotlightCount.textContent = ISONEM_PRODUCTS_DATA.length + " Ürün Kataloğu";
    }
    attachSpotlightItemEvents();
  }

  function performSpotlightSearch(query) {
    if (!spotlightResults) return;
    var normQ = normalizeTr(query);
    spotlightResults.innerHTML = "";
    spotlightSelectedIdx = -1;

    if (!normQ) {
      renderSpotlightInitial();
      return;
    }

    var tokens = normQ.split(" ").filter(Boolean);
    var matches = ISONEM_PRODUCTS_DATA.filter(function(item) {
      var target = normalizeTr(item.name + " " + (item.desc || "") + " " + (item.badge || "") + " " + (item.tag || "") + " " + (item.meta ? item.meta.join(" ") : ""));
      return tokens.every(function(t) { return target.indexOf(t) !== -1; });
    });

    if (spotlightCount) {
      spotlightCount.textContent = matches.length + " Sonuç Bulundu";
    }

    if (!matches.length) {
      var empty = document.createElement("div");
      empty.className = "pv-spotlight-empty";
      empty.innerHTML = [
        "<div class=\"pv-spotlight-empty-icon\"><svg width=\"32\" height=\"32\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"><circle cx=\"11\" cy=\"11\" r=\"8\"/><line x1=\"21\" y1=\"21\" x2=\"16.65\" y2=\"16.65\"/></svg></div>",
        "<p class=\"pv-spotlight-empty-title\">\"" + query.replace(/</g, "&lt;") + "\" için ürün bulunamadı</p>",
        "<p class=\"pv-spotlight-empty-sub\">Farklı bir arama terimi deneyin veya WhatsApp hattımızdan direkt bilgi alın.</p>"
      ].join("");
      spotlightResults.appendChild(empty);
      return;
    }

    matches.forEach(function(item) {
      spotlightResults.appendChild(createSpotlightItemEl(item));
    });
    attachSpotlightItemEvents();
  }

  function highlightSpotlightItem(items, idx) {
    items.forEach(function(it) { it.classList.remove("selected"); });
    if (idx >= 0 && idx < items.length) {
      items[idx].classList.add("selected");
      items[idx].scrollIntoView({ block: "nearest" });
      spotlightSelectedIdx = idx;
    } else {
      spotlightSelectedIdx = -1;
    }
  }

  function attachSpotlightItemEvents() {
    if (!spotlightResults) return;
    var items = spotlightResults.querySelectorAll(".pv-spotlight-item");
    items.forEach(function(item, idx) {
      item.addEventListener("mouseenter", function() {
        highlightSpotlightItem(items, idx);
      });
    });
  }

  if (spotlightTrigger) spotlightTrigger.addEventListener("click", openSpotlight);
  if (spotlightCloseBtn) spotlightCloseBtn.addEventListener("click", closeSpotlight);
  if (spotlightBackdrop) {
    spotlightBackdrop.addEventListener("click", function(e) {
      if (e.target === spotlightBackdrop) closeSpotlight();
    });
  }

  window.addEventListener("keydown", function(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (spotlightBackdrop && spotlightBackdrop.classList.contains("open")) {
        closeSpotlight();
      } else {
        openSpotlight();
      }
    } else if (e.key === "Escape" && spotlightBackdrop && spotlightBackdrop.classList.contains("open")) {
      closeSpotlight();
    }
  });

  if (spotlightInput) {
    spotlightInput.addEventListener("input", function(e) {
      performSpotlightSearch(e.target.value);
    });

    spotlightInput.addEventListener("keydown", function(e) {
      var items = spotlightResults ? spotlightResults.querySelectorAll(".pv-spotlight-item") : [];
      if (!items.length) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        var nextIdx = spotlightSelectedIdx + 1;
        if (nextIdx >= items.length) nextIdx = 0;
        highlightSpotlightItem(items, nextIdx);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        var prevIdx = spotlightSelectedIdx - 1;
        if (prevIdx < 0) prevIdx = items.length - 1;
        highlightSpotlightItem(items, prevIdx);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (spotlightSelectedIdx >= 0 && spotlightSelectedIdx < items.length) {
          items[spotlightSelectedIdx].click();
        } else if (items.length > 0) {
          items[0].click();
        }
      }
    });
  }

  /* Legacy #urun-<slug> deep-link fallback */
  var initialHash = (window.location.hash || "").replace(/^#/, "");
  if (initialHash.indexOf("urun-") === 0) {
    var legacySlug = initialHash.replace(/^urun-/, "");
    if (ISONEM_PRODUCTS_DATA.some(function(p) { return p.id === legacySlug; })) {
      window.location.replace(toLocalHref("/urun/" + legacySlug));
    }
  } else if (initialHash && document.getElementById(initialHash)) {
    setActiveJumpLink(initialHash);
  }
})();
