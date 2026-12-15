//> using scala 3.3.4
//> using dep com.lihaoyi::cask:0.11.3
//> using dep org.xerial:sqlite-jdbc:3.47.1.0

import scala.annotation.tailrec
import scala.util.{Try, Using}
import java.net.{URLDecoder, URLEncoder}
import java.time.Instant

object Sistembalbako:
    def tentgrade(posdaun: String): String = posdaun.trim.toLowerCase match
        case "bawah"  => "Grade C"
        case "tengah" => "Grade B"
        case "atas"   => "Grade A"
        case _        => "Grade Kosong"

    def lossrateferment(grade: String): Double = grade match
        case "Grade A" => 0.15
        case "Grade B" => 0.12
        case "Grade C" => 0.10
        case _         => 0.20

    val ambilkadarair: Balbako => Double = _.kadarair

    val tentindakan: Double => String = kadar =>
        if kadar > 18.0 then "Jemur"
        else if kadar < 12.0 then "Oven"
        else "Siap Giling"

    val tindakan: Balbako => String = ambilkadarair andThen tentindakan

    def prosesbal(b: Balbako, asal: String, binId: String): Either[String, BalData] =
        if b.id.trim.isEmpty then Left("ID Tidak Boleh Kosong")
        else if b.berat <= 0 then Left("Berat Tidak Boleh 0")
        else if b.kadarair < 0 || b.kadarair > 100 then Left("Kadar Air Tidak Valid")
        else
            val grade         = tentgrade(b.posdaun)
            val lossRate      = lossrateferment(grade)
            val hasilTindakan = tindakan(b)
            val beratAkhir    = BigDecimal(b.berat * (1.0 - lossRate)).setScale(2, BigDecimal.RoundingMode.HALF_UP).toDouble
            val status = hasilTindakan match
                case "Jemur" => "Proses Jemur"
                case "Oven"  => "Proses Oven"
                case _       => "Siap Giling"
            Right(BalData(b.id.trim.toUpperCase, b.berat, b.kadarair, b.posdaun.capitalize, grade, lossRate, beratAkhir, hasilTindakan, asal, binId, status))

    @tailrec
    def hitungtberat(list: List[BalData], acc: Double = 0.0): Double = list match
        case Nil          => acc
        case head :: tail => hitungtberat(tail, acc + head.beratAkhir)

    val hargapgrade: String => Double =
        case "Grade A" => 135000.0
        case "Grade B" => 105000.0
        case _         => 75000.0

    def hitungnilai(list: List[BalData], fharga: String => Double): Double =
        list.foldLeft(0.0)((acc, b) => acc + b.beratAkhir * fharga(b.grade))

    def saringbal(list: List[BalData], predikat: BalData => Boolean): List[BalData] =
        list.filter(predikat)

    def adalahBinAman(bin: BinGudang): Boolean =
        bin.suhu >= 25.0 && bin.suhu <= 30.0 && bin.kelembapan >= 65 && bin.kelembapan <= 75

    def beratGradeABinAman(bins: List[BinGudang], balList: List[BalData]): Double =
        bins.filter(adalahBinAman)
            .flatMap(bin => balList.filter(b => b.binId == bin.id && b.grade == "Grade A" && b.status != "Terkirim"))
            .map(_.beratAkhir).sum

object OurBakoApp extends cask.MainRoutes:
    Database.init()
    override def port: Int = 8080

    private def params(raw: String): Map[String, String] =
        Option(raw).getOrElse("").split("&").toList.flatMap { s =>
            s.split("=", 2).toList match
                case k :: v :: Nil if k.nonEmpty => Some(URLDecoder.decode(k, "UTF-8") -> URLDecoder.decode(v, "UTF-8").trim)
                case _                           => None
        }.toMap

    private def roleOf(req: cask.Request): Option[String] =
        req.cookies.get("role").map(_.value).filter(r => r == "admin" || r == "guest")
    private def isAdmin(req: cask.Request): Boolean = roleOf(req).contains("admin")
    private def fmtKg(n: Double): String            = f"$n%.2f kg"
    private def rupiah(n: Double): String           = f"Rp $n%,.0f".replace(",", ".")
    private def enc(s: String): String              = URLEncoder.encode(s, "UTF-8")
    private def emptyRow(cols: Int, msg: String): String =
        s"""<tr><td colspan="$cols" class="empty-cell">$msg</td></tr>"""

    private def go(url: String, cookies: Seq[cask.Cookie] = Nil) =
        cask.Response("", 303, Seq("Location" -> url), cookies)

    private def renderHtml(file: String, role: String, req: cask.Request, data: Map[String, String] = Map.empty) =
        val q = params(req.exchange.getQueryString)
        val notif = q.get("msg").map(m => s"""<div class="alert ok">$m</div>""").getOrElse("") +
                    q.get("err").map(e => s"""<div class="alert err">$e</div>""").getOrElse("")
        val base = Map(
            "ROLE_CLASS" -> s"role-$role",
            "ROLE_LABEL" -> (if role == "admin" then "Admin" else "Guest (Hanya Lihat)"),
            "NOTIF"      -> notif
        ) ++ data
        val tpl  = Using.resource(scala.io.Source.fromFile(s"public/$file", "UTF-8"))(_.mkString)
        val html = base.foldLeft(tpl) { case (acc, (k, v)) => acc.replace(s"{{$k}}", v) }
        cask.Response(html, 200, Seq("Content-Type" -> "text/html; charset=utf-8"))

    @cask.get("/style.css")
    def css() =
        val isi = Using.resource(scala.io.Source.fromFile("public/style.css", "UTF-8"))(_.mkString)
        cask.Response(isi, 200, Seq("Content-Type" -> "text/css; charset=utf-8"))

    @cask.get("/")
    def home(req: cask.Request) = if roleOf(req).isDefined then go("/dashboard") else go("/login")

    @cask.get("/login")
    def loginPage(req: cask.Request) = renderHtml("login.html", "guest", req)

    @cask.post("/login")
    def doLogin(req: cask.Request) =
        val f = params(req.text())
        if f.get("mode").contains("guest") then go("/dashboard", Seq(cask.Cookie("role", "guest", path = "/")))
        else if f.get("user").contains("admin") && f.get("pass").contains("admin123") then
            go("/dashboard", Seq(cask.Cookie("role", "admin", path = "/")))
        else go("/login?err=" + enc("Login gagal! Gunakan admin / admin123"))

    @cask.get("/logout")
    def logout() = go("/login", Seq(cask.Cookie("role", "", path = "/", expires = Instant.EPOCH)))

    @cask.get("/dashboard")
    def dashboard(req: cask.Request) = roleOf(req).fold(go("/login")) { role =>
        val aktif   = Database.semuaBal().filter(_.status != "Terkirim")
        val bins    = Database.semuaBin()
        val pesanan = Database.semuaPesanan()
        val perGrd  = aktif.groupBy(_.grade)

        val listGrade = List("Grade A", "Grade B", "Grade C")
            .map(g => s"<li><strong>$g:</strong> ${perGrd.getOrElse(g, Nil).size} bal</li>").mkString
        val rowsBin =
            if bins.isEmpty then emptyRow(5, "Belum ada data bin.")
            else bins.map { b =>
                val isi = fmtKg(Sistembalbako.hitungtberat(aktif.filter(_.binId == b.id)))
                val st  = if Sistembalbako.adalahBinAman(b) then "Aman" else "Pantau"
                s"<tr><td>${b.id}</td><td>$isi / ${b.kapasitas} kg</td><td>${b.suhu}°C</td><td>${b.kelembapan}%</td><td>$st</td></tr>"
            }.mkString

        renderHtml("dashboard.html", role, req, Map(
            "TOTAL_BAL"     -> s"${aktif.size} Bal",
            "TOTAL_BERAT"   -> fmtKg(Sistembalbako.hitungtberat(aktif)),
            "GRADE_A_AMAN"  -> fmtKg(Sistembalbako.beratGradeABinAman(bins, aktif)),
            "TOTAL_PESANAN" -> s"${pesanan.size} Pesanan",
            "LIST_GRADE"    -> listGrade,
            "ROWS_BIN"      -> rowsBin
        ))
    }

    @cask.get("/grading")
    def grading(req: cask.Request) = roleOf(req).fold(go("/login")) { role =>
        val optBin = Database.semuaBin().map(b => s"""<option value="${b.id}">Bin ${b.id}</option>""").mkString
        val aktifGrading = Database.semuaBal().filter(_.status != "Terkirim")
        val rows =
            if aktifGrading.isEmpty then emptyRow(8, "Belum ada bal aktif di gudang.")
            else aktifGrading.map { b =>
                s"<tr><td>${b.id}</td><td>${b.asal}</td><td>${b.posisiDaun}</td><td>${b.beratAwal} kg</td><td>${b.kadarAir}%</td><td><strong>${b.grade}</strong></td><td>${b.tindakan}</td><td><strong>${b.beratAkhir} kg</strong></td></tr>"
            }.mkString
        renderHtml("grading.html", role, req, Map("OPT_BIN" -> optBin, "ROWS_GRADING" -> rows))
    }

    @cask.post("/grading/tambah")
    def tambahBal(req: cask.Request) =
        if !isAdmin(req) then go("/grading?err=" + enc("Akses khusus Admin!"))
        else
            val f   = params(req.text())
            val raw = Balbako(
                f.getOrElse("id", ""),
                Try(f("berat").toDouble).getOrElse(0.0),
                Try(f("kadar").toDouble).getOrElse(0.0),
                f.getOrElse("posisi", "Tengah")
            )
            Sistembalbako.prosesbal(raw, f.getOrElse("asal", "-"), f.getOrElse("bin", "B1")) match
                case Left(err) => go("/grading?err=" + enc(err))
                case Right(bal) =>
                    if Database.semuaBal().exists(_.id == bal.id) then
                        go("/grading?err=" + enc("ID Bal sudah terdaftar!"))
                    else
                        Database.simpanBal(bal)
                        go("/grading?msg=" + enc(s"Bal ${bal.id} (${bal.grade}) tersimpan!"))

    @cask.get("/inventaris")
    def inventaris(req: cask.Request) = roleOf(req).fold(go("/login")) { role =>
        val q    = params(req.exchange.getQueryString)
        val cari = q.getOrElse("q", "").toLowerCase
        val grd  = q.getOrElse("grade", "ALL")

        val hasil = Sistembalbako.saringbal(
            Database.semuaBal().filter(_.status != "Terkirim"),
            b =>
                (cari.isEmpty || b.id.toLowerCase.contains(cari) || b.asal.toLowerCase.contains(cari)) &&
                (grd == "ALL" || b.grade == grd)
        )
        val optBin = Database.semuaBin().map(b => s"""<option value="${b.id}">${b.id} (${b.suhu}°C, ${b.kelembapan}%)</option>""").mkString
        val statuses = List("Tersimpan", "Siap Giling", "Proses Oven", "Proses Jemur")
        val rows =
            if hasil.isEmpty then emptyRow(8, "Tidak ada bal yang cocok dengan filter.")
            else hasil.map { b =>
                val optStatus = statuses.map { st =>
                    val sel = if st == b.status then " selected" else ""
                    s"<option$sel>$st</option>"
                }.mkString
                s"""<tr>
                   |  <td>${b.id}</td><td>${b.asal}</td><td>${b.grade}</td><td>${b.beratAkhir} kg</td><td>${b.kadarAir}%</td><td>${b.binId}</td><td>${b.status}</td>
                   |  <td class="admin-only">
                   |    <form action="/inventaris/status" method="post" class="inline">
                   |      <input type="hidden" name="id" value="${b.id}">
                   |      <select name="status" aria-label="Status bal ${b.id}">$optStatus</select>
                   |      <button type="submit">Ubah</button>
                   |    </form>
                   |    <form action="/inventaris/hapus" method="post" class="inline" onsubmit="return confirm('Hapus bal ${b.id}?')">
                   |      <input type="hidden" name="id" value="${b.id}"><button type="submit" class="danger">Hapus</button>
                   |    </form>
                   |  </td>
                   |</tr>""".stripMargin
            }.mkString

        renderHtml("inventaris.html", role, req, Map("CARI" -> cari, "OPT_BIN" -> optBin, "ROWS_INVENTARIS" -> rows))
    }

    @cask.post("/inventaris/status")
    def ubahStatus(req: cask.Request) =
        if isAdmin(req) then
            val f = params(req.text())
            Database.ubahStatusBal(f("id"), f("status"))
        go("/inventaris?msg=" + enc("Status diperbarui."))

    @cask.post("/inventaris/hapus")
    def hapus(req: cask.Request) =
        if isAdmin(req) then
            val f = params(req.text())
            Database.hapusBal(f("id"))
        go("/inventaris?msg=" + enc("Bal dihapus."))

    @cask.post("/inventaris/bin")
    def ubahBin(req: cask.Request) =
        if isAdmin(req) then
            val f = params(req.text())
            Database.updateBin(f("bin"), Try(f("suhu").toDouble).getOrElse(28.0), Try(f("lembap").toInt).getOrElse(70))
        go("/inventaris?msg=" + enc("Kondisi bin diperbarui."))

    @cask.get("/pengiriman")
    def pengiriman(req: cask.Request) = roleOf(req).fold(go("/login")) { role =>
        val pesanan = Database.semuaPesanan()
        val rows =
            if pesanan.isEmpty then emptyRow(6, "Belum ada pesanan pengiriman.")
            else pesanan.map { p =>
                s"<tr><td>${p.kode}</td><td>${p.pemesan}</td><td>${p.grade}</td><td>${p.jumlah} bal (${fmtKg(p.totalBerat)})</td><td><strong>${rupiah(p.totalNilai)}</strong></td><td>${p.asalBal}</td></tr>"
            }.mkString
        renderHtml("pengiriman.html", role, req, Map("ROWS_PESANAN" -> rows))
    }

    @cask.post("/pengiriman/buat")
    def buatPesanan(req: cask.Request) =
        if !isAdmin(req) then go("/pengiriman")
        else
            val f        = params(req.text())
            val kode     = f.getOrElse("kode", "").toUpperCase
            val grade    = f.getOrElse("grade", "Grade A")
            val jumlah   = Try(f("jumlah").toInt).getOrElse(1)
            val stokSiap = Database.semuaBal().filter(b => b.grade == grade && (b.status == "Tersimpan" || b.status == "Siap Giling"))

            if Database.semuaPesanan().exists(_.kode == kode) then
                go("/pengiriman?err=" + enc("Kode pesanan sudah dipakai!"))
            else if stokSiap.size < jumlah then
                go("/pengiriman?err=" + enc(s"Stok $grade siap kirim kurang (tersedia ${stokSiap.size} bal)."))
            else
                val dipilih = stokSiap.take(jumlah)
                val p = Pesanan(
                    kode,
                    f.getOrElse("pemesan", "-"),
                    grade,
                    jumlah,
                    Sistembalbako.hitungtberat(dipilih),
                    Sistembalbako.hitungnilai(dipilih, Sistembalbako.hargapgrade),
                    dipilih.map(b => s"${b.id} (${b.asal})").mkString(", ")
                )
                Database.simpanPesanan(p, dipilih.map(_.id))
                go("/pengiriman?msg=" + enc(s"Pesanan $kode berhasil dikirim!"))

    @cask.get("/helper")
    def helper(req: cask.Request) = roleOf(req).fold(go("/login")) { role =>
        renderHtml("helper.html", role, req)
    }

    @cask.get("/profil")
    def profil(req: cask.Request) = roleOf(req).fold(go("/login")) { role =>
        renderHtml("profil.html", role, req)
    }

    initialize()