<div align="right">🌐 <a href="README.md">English</a></div>

<div align="center">

# Forma Studio

### Arayüzleri görsel olarak tasarla. Akışları oluştur. Masaüstü kodu üret.

Forma Studio; uygulama arayüzlerini, düğüm tabanlı davranışları ve backend veri modellerini tek bir çalışma alanında tasarlamanızı sağlayan açık kaynaklı bir görsel stüdyodur.

[![GitHub stars](https://img.shields.io/github/stars/mehmetSoftwarea12/FormaStudio?style=for-the-badge&logo=github)](https://github.com/mehmetSoftwarea12/FormaStudio/stargazers)
[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![React](https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Masa%C3%BCst%C3%BC-Electron-47848f?style=for-the-badge&logo=electron)](https://www.electronjs.org/)

</div>

## Forma Studio'yu keşfedin

### Karşılama ekranı

Hazır şablonlardan biriyle veya boş bir tuvalle başlayın.

![Hazır şablonlarıyla Forma Studio karşılama ekranı](docs/images/welcome-screen.png)

### Görsel tuval ve düğüm tabanlı akış editörü

Tuval üzerinde arayüzünüzü oluşturun, ardından etkileşimli davranışları tanımlamak için akış düğümlerini bağlayın.

![Görsel arayüz tuvali ve düğüm tabanlı akış editörü](docs/images/visual-canvas-flow-editor.png)

### Backend ve veritabanı tasarımcısı

Görsel tasarımcıda tabloları, alanları, ilişkileri ve backend ayarlarını modelleyin.

![Forma Studio backend ve veritabanı tasarımcısı](docs/images/backend-database-designer.png)

## Neler yapabilirsiniz?

- **Görsel UI tuvali** — Bileşenleri yerleştirin, yerleşimleri düzenleyin ve duyarlı ekran kırılımlarıyla çalışın.
- **Düğüm tabanlı akış motoru** — Uygulama davranışlarını görsel olarak modellemek için tetikleyicileri, verileri ve eylemleri bağlayın.
- **Çok dilli kod üretimi** — **TypeScript + React, Python + PySide6, C# + Avalonia, Rust + Slint ve C++ + Qt** için proje dosyaları üretin.
- **Görsel backend ve veritabanı tasarımcısı** — **PostgreSQL, SQLite, MySQL, MongoDB ve Redis** için veri modelleri yapılandırın; ilişkisel hedefler için SQL şeması, MongoDB için doğrulama şeması dışa aktarın.
- **ZIP dışa aktarımı** — Üretilen proje dosyalarını tek bir ZIP paketi olarak indirin.
- **Windows masaüstü paketi** — Forma Studio'yu Electron ile kurulabilir bir uygulama olarak paketleyin.

## Başlarken

### Gereksinimler

- Node.js 20 veya üzeri
- npm

### Yerelde çalıştırma

```powershell
git clone https://github.com/mehmetSoftwarea12/FormaStudio.git
cd FormaStudio
npm install
npm run dev
```

Vite'ın gösterdiği yerel adresi açın (varsayılan: `http://localhost:3000`).

### Derleme ve kontrol

```powershell
npm run lint
npm run build
```

### Windows kurulum paketi oluşturma

```powershell
npm run package:win
```

Kurulum paketi `release/` klasörüne oluşturulur.

## Katkıda bulunma

Issue ve pull request'ler memnuniyetle karşılanır. Kapsamlı değişikliklerden önce önerilen yaklaşımı görüşmek için issue açın.

## Lisans

Forma Studio [MIT Lisansı](LICENSE) ile yayımlanır.
