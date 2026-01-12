const firebaseConfig = {
    apiKey: "AIzaSyCmPKLOrs50CZStqH64KLms744KkQz-L1k",
    authDomain: "chat-90f5f.firebaseapp.com",
    databaseURL: "https://chat-90f5f-default-rtdb.firebaseio.com",
    projectId: "chat-90f5f",
    storageBucket: "chat-90f5f.firebasestorage.app",
    messagingSenderId: "570802499980",
    appId: "1:570802499980:web:fd62f5672342d5786893f9"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();
let aktifKullanici = "";
let cihazOturumId = ""; 
let ilkYukleme = true;

// --- GÜVENLİK ---
document.addEventListener('contextmenu', e => e.preventDefault(), false);
document.addEventListener('keydown', e => {
    if (e.keyCode == 123 || (e.ctrlKey && e.shiftKey && (e.keyCode == 73 || e.keyCode == 74)) || (e.ctrlKey && e.keyCode == 85)) {
        e.preventDefault();
    }
});

// SESLER
const sesMesaj = new Audio('ses.mp3');   
const sesAcil = new Audio('acil.mp3');   
const sesKapan = new Audio('kapan.mp3'); 

// BİLDİRİM
function bildirimGoster(mesaj) { 
    const kutu = document.getElementById("bildirim-kutusu");
    document.getElementById("bildirim-metni").innerText = mesaj; 
    kutu.style.display = "flex"; 
    setTimeout(() => { kutu.classList.add("active"); }, 10);
}

function bildirimKapat() { 
    const kutu = document.getElementById("bildirim-kutusu");
    kutu.classList.remove("active"); 
    setTimeout(() => { kutu.style.display = "none"; }, 400); 
}

// KOYU ARKA PLANDA PARLAYAN RENK ÜRETME (HSL MANTIĞI)
function renkUret(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash % 360);
    return `hsl(${h}, 85%, 75%)`; // Parlak, neon pastel tonlar
}

// FOTOĞRAFI EKRANDA BÜYÜT (Animasyonlu)
function fotoBuyut(src) {
    const modal = document.getElementById("foto-modal");
    const img = document.getElementById("modal-resim");
    if(modal && img) {
        img.src = src;
        modal.style.display = "flex";
        setTimeout(() => { modal.classList.add("acik"); }, 10);
    }
}

// FOTOĞRAFI KAPAT (Animasyonlu)
function fotoKapat() {
    const modal = document.getElementById("foto-modal");
    if(modal) {
        modal.classList.remove("acik");
        setTimeout(() => { modal.style.display = "none"; }, 300);
    }
}

// GİRİŞ YAP
function girisYap() {
    const uRaw = document.getElementById("kullanici-adi").value.trim();
    const p = document.getElementById("sifre-kutusu").value;
    const gEkran = document.getElementById("giris-ekrani");
    const mEkran = document.getElementById("mesaj-ekrani");

    if(!uRaw || !p) return bildirimGoster("Boş alan bırakma!");

    db.ref("kullanicilar/" + uRaw).once("value", s => {
        if (s.exists() && s.val().sifre === p) {
            if (s.val().aktifOturum && s.val().aktifOturum !== "") {
                bildirimGoster("Bu hesap şu an başka bir cihazda aktif!");
                return;
            }
            cihazOturumId = "id_" + Math.random().toString(36).substr(2, 9);
            db.ref('kullanicilar/' + uRaw + '/aktifOturum').set(cihazOturumId);
            db.ref('kullanicilar/' + uRaw + '/aktifOturum').onDisconnect().remove();

            sesAcil.play();
            aktifKullanici = uRaw;
            document.getElementById("user-display").innerText = "@" + uRaw;
            gEkran.style.opacity = "0";
            gEkran.style.transform = "scale(0.9)";
            document.body.classList.add("oda-aktif");

            setTimeout(() => {
                gEkran.style.display = "none";
                mEkran.style.display = "flex";
                setTimeout(() => {
                    mEkran.style.opacity = "1";
                    mEkran.style.transform = "translateY(0)";
                }, 50);
                mesajlariYukle(); 
                aktiflikTakibi(); 
                yaziyorTakibi();
            }, 600);
        } else {
            bildirimGoster(s.exists() ? "Şifre yanlış!" : "Kullanıcı bulunamadı!");
        }
    });
}

// ÇIKIŞ YAP (SES KESİLME VE YENİLEME HATASI ÇÖZÜLDÜ)
function cikisYap() {
    const mEkran = document.getElementById("mesaj-ekrani");
    const gEkran = document.getElementById("giris-ekrani");

    if(aktifKullanici) { 
        db.ref('online_count/' + aktifKullanici).remove();
        db.ref('kullanicilar/' + aktifKullanici + '/aktifOturum').remove();
        db.ref('sohbet').off(); 
        db.ref('yaziyor').off();
        db.ref('yaziyor/' + aktifKullanici).remove();
    }
    
    sesKapan.play(); 
    
    mEkran.style.opacity = "0";
    mEkran.style.transform = "translateY(20px)";
    document.body.classList.remove("oda-aktif");

    setTimeout(() => {
        mEkran.style.display = "none";
        gEkran.style.display = "block";
        setTimeout(() => {
            gEkran.style.opacity = "1";
            gEkran.style.transform = "scale(1)";
        }, 50);

        document.getElementById("kullanici-adi").value = "";
        document.getElementById("sifre-kutusu").value = "";
        document.getElementById("mesajlar").innerHTML = "";
        aktifKullanici = "";
        cihazOturumId = "";
        ilkYukleme = true;
    }, 600);
}

// KAYİT OL
function kayitOl() {
    const u = document.getElementById("kullanici-adi").value.trim();
    const p = document.getElementById("sifre-kutusu").value;
    if (u.length < 3) return bildirimGoster("Kullanıcı adı en az 3 harf olmalı!");
    const sadeceIlkHarfBuyuk = u[0] === u[0].toUpperCase() && u.slice(1) === u.slice(1).toLowerCase();
    if (!sadeceIlkHarfBuyuk) return bildirimGoster("Sadece ilk harf büyük olmalı!");
    if (p.length < 5) return bildirimGoster("Şifre en az 5 harf olmalı!");

    db.ref("kullanicilar/" + u).once("value", s => {
        if (s.exists()) bildirimGoster("Bu isim alınmış!");
        else db.ref("kullanicilar/" + u).set({ sifre: p, aktifOturum: "" }).then(() => bildirimGoster("Kayıt başarılı!"));
    });
}

// DOSYA GÖNDERME
function dosyaGonder(input) {
    if (input.files && input.files[0]) {
        const d = input.files[0];
        const r = new FileReader();
        r.onload = e => {
            db.ref("sohbet").push({ 
                gonderen: aktifKullanici, 
                mesaj: "", 
                zaman: Date.now(), 
                dosya: e.target.result, 
                dosyaTipi: d.type, 
                dosyaAdi: d.name 
            });
        };
        r.readAsDataURL(d);
        input.value = "";
    }
}

// MESAJLARI YÜKLE (SAĞ-SOL HİZALAMA VE RENK BAĞLANTISI)
function mesajlariYukle() {
    const k = document.getElementById("mesajlar");
    db.ref("sohbet").off(); 
    k.innerHTML = ""; 

    db.ref("sohbet").on("child_added", (s) => {
        const d = s.val();
        let icerik = d.mesaj;

        if (d.dosya) {
            if (d.dosyaTipi.startsWith("image/")) {
                icerik = `<div class="foto-buton" onclick="fotoBuyut('${d.dosya}')">📷 1 Fotoğraf</div>`;
            } else {
                icerik = `<a href="${d.dosya}" download="${d.dosyaAdi}" class="dosya-link">📄 ${d.dosyaAdi}</a>`;
            }
        }

        // MESAJIN KİME AİT OLDUĞUNU KONTROL ET
        const mesajSinifi = (d.gonderen === aktifKullanici) ? "benim" : "başkası";

        const balon = document.createElement("div");
        balon.className = `mesaj-balonu ${mesajSinifi}`;
        balon.innerHTML = `
            <span style="color:${renkUret(d.gonderen)}; font-size:0.75rem; font-weight:bold; display:block; margin-bottom:3px;">
                ${d.gonderen === aktifKullanici ? "Sen" : d.gonderen}
            </span>
            <div>${icerik}</div>
            <span style="font-size:0.6rem; color:rgba(255,255,255,0.4); display:block; text-align:right; margin-top:5px;">
                ${new Date(d.zaman).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
            </span>
        `;
        k.appendChild(balon);

        if (!ilkYukleme && d.gonderen !== aktifKullanici) {
            sesMesaj.pause(); sesMesaj.currentTime = 0;
            sesMesaj.play().catch(e => {});
        }
        k.scrollTo({ top: k.scrollHeight, behavior: ilkYukleme ? 'auto' : 'smooth' });
    });

    db.ref("sohbet").once("value", () => { ilkYukleme = false; });
}

// AKTİFLİK VE YAZIYOR TAKİBİ
function aktiflikTakibi() {
    const onlineRef = db.ref('online_count/' + aktifKullanici);
    onlineRef.set(true);
    onlineRef.onDisconnect().remove();
    db.ref('online_count').on('value', (s) => {
        const sayi = document.getElementById("aktif-sayisi");
        if(sayi) sayi.innerText = (s.numChildren() || 0) + " Kişi Aktif";
    });
}

function yaziyorBilgisiGonder() {
    if(aktifKullanici) {
        db.ref('yaziyor/' + aktifKullanici).set(true);
        setTimeout(() => { if(aktifKullanici) db.ref('yaziyor/' + aktifKullanici).remove(); }, 2000);
    }
}

function yaziyorTakibi() {
    db.ref('yaziyor').on('value', (s) => {
        let y = [];
        s.forEach(c => { if(c.key !== aktifKullanici) y.push(c.key); });
        const alan = document.getElementById("yaziyor-alani");
        if(alan) alan.innerText = y.length > 0 ? y.join(", ") + " yazıyor..." : "";
    });
}

function mesajGonder() {
    let m = document.getElementById("mesaj-metni").value;
    if(m.trim() && aktifKullanici) {
        db.ref("sohbet").push({ gonderen: aktifKullanici, mesaj: m, zaman: Date.now() });
        document.getElementById("mesaj-metni").value = "";
        db.ref('yaziyor/' + aktifKullanici).remove();
    }
}

document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && document.activeElement.id === "mesaj-metni") mesajGonder();
});

document.getElementById("foto-modal").onclick = fotoKapat;