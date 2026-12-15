//> using scala 3.3.4
//> using dep com.lihaoyi::cask:0.11.3
//> using dep org.xerial:sqlite-jdbc:3.55.0.0
//> using dep org.slf4j:slf4j-nop:2.0.16

import scala.annotation.tailrec
import scala.util.{Try, Using}
import java.net.{URLDecoder, URLEncoder}
import java.time.Instant

object Sistembalbako:
    // Klasifikasi Posisi Daun SNI 01-4401-2006: T (Pucuk), B (Atas), C (Tengah), X (Kaki), P (Pasir)
    val daftarGradeSNI: List[(String, String)] = List(
        "Grade T" -> "Pucuk (Tips)",
        "Grade B" -> "Atas (Leafs)",
        "Grade C" -> "Tengah (Cutters)",
        "Grade X" -> "Kaki (Lugs)",
        "Grade P" -> "Pasir (Primings)"
    )

    def tentgrade(posdaun: String): String = posdaun.trim.toLowerCase match
        case "pucuk" | "tips" | "t"     => "Grade T"
        case "atas" | "leafs" | "b"     => "Grade B"
        case "tengah" | "cutters" | "c" => "Grade C"
        case "kaki" | "lugs" | "x"      => "Grade X"
        case "pasir" | "primings" | "p" => "Grade P"
        case _                          => "Grade Kosong"

    def lossrateferment(grade: String): Double = grade match
        case "Grade T" => 0.15
        case "Grade B" => 0.14
        case "Grade C" => 0.12
        case "Grade X" => 0.10
        case "Grade P" => 0.08
        case _         => 0.20

    val ambilkadarair: Balbako => Double = _.kadarair

    // Syarat umum mutu SNI 01-4401-2006: kadar air maksimal 15%
    val tentindakan: Double => String = kadar =>
        if kadar > 15.0 then "Jemur"
        else if kadar < 12.0 then "Oven"
        else "Siap Giling"

    val tindakan: Balbako => String = ambilkadarair andThen tentindakan

    def prosesbal(b: Balbako, asal: String, binId: String): Either[String, BalData] =
        if b.id.trim.isEmpty then Left("ID Tidak Boleh Kosong")
        else if b.berat <= 0 || b.berat > 80.0 then Left("Berat bal harus antara 0.1 kg sampai 80 kg (SNI 01-4401-2006)")
        else if b.kadarair < 0 || b.kadarair > 100 then Left("Kadar Air Tidak Valid")
        else
            val grade         = tentgrade(b.posdaun)
            val lossRate      = lossrateferment(grade)
            val hasilTindakan = tindakan(b)
            val beratAkhir    = BigDecimal(b.berat * (1.0 - lossRate)).setScale(2, BigDecimal.RoundingMode.HALF_UP).toDouble
            Right(BalData(b.id.trim.toUpperCase, b.berat, b.kadarair, b.posdaun.capitalize, grade, lossRate, beratAkhir, hasilTindakan, asal, binId, "Belum Dikirim"))

    @tailrec
    def hitungtberat(list: List[BalData], acc: Double = 0.0): Double = list match
        case Nil          => acc
        case head :: tail => hitungtberat(tail, acc + head.beratAkhir)

    val hargapgrade: String => Double =
        case "Grade T" => 145000.0
        case "Grade B" => 135000.0
        case "Grade C" => 120000.0
        case "Grade X" => 95000.0
        case "Grade P" => 75000.0
        case _         => 60000.0

    def hitungnilai(list: List[BalData], fharga: String => Double): Double =
        list.foldLeft(0.0)((acc, b) => acc + b.beratAkhir * fharga(b.grade))

    def saringbal(list: List[BalData], predikat: BalData => Boolean): List[BalData] =
        list.filter(predikat)

    // Bal dengan tindakan Siap Giling yang boleh masuk ke proses pengiriman
    def balSiapGiling(balList: List[BalData]): List[BalData] =
        balList.filter(_.tindakan == "Siap Giling")

    // Function Chaining: flatMap -> filter -> map -> sum
    def beratSiapKirimDiBin(bins: List[BinGudang], balList: List[BalData]): Double =
        bins.flatMap(bin => balList.filter(b => b.binId == bin.id && b.tindakan == "Siap Giling" && b.status == "Belum Dikirim"))
            .map(_.beratAkhir).sum

object OurBakoApp extends cask.MainRoutes:
    Database.init()
    println("Server Our-Bako berjalan di http://localhost:8080")
    override def port: Int = 8080

    private def params(raw: String): Map[String, String] =
        Option(raw).getOrElse("").split("&").toList.flatMap { s =>
            s.split("=", 2).toList match
                case k :: v :: Nil if k.nonEmpty => Some(URLDecoder.decode(k, "UTF-8") -> URLDecoder.decode(v, "UTF-8").trim)
                case _                           => None
        }.toMap

    private def roleOf(req: cask.Request): Option[String] =
        req.cookies.get("role").map(_.value).filter(r => r == "admin" || r == "guest")
    private def userOf(req: cask.Request, role: String): String =
        req.cookies.get("username").map(_.value).filter(_.nonEmpty).getOrElse(if role == "admin" then "admin" else "Guest")
    private def isAdmin(req: cask.Request): Boolean = roleOf(req).contains("admin")
    private def fmtKg(n: Double): String            = f"$n%.2f kg"
    private def rupiah(n: Double): String           = f"Rp $n%,.0f".replace(",", ".")
    private def enc(s: String): String              = URLEncoder.encode(s, "UTF-8")
    private def sel(curr: String, target: String): String = if curr == target then " selected" else ""
    private def emptyRow(cols: Int, msg: String): String =
        s"""<tr><td colspan="$cols" class="empty-cell">$msg</td></tr>"""

    private def go(url: String, cookies: Seq[cask.Cookie] = Nil) =
        cask.Response("", 303, Seq("Location" -> url), cookies)

    private def renderHtml(
        file: String,
        role: String,
        req: cask.Request,
        data: Map[String, String] = Map.empty,
        msg: Option[String] = None,
        err: Option[String] = None
    ) =
        val notif = msg.filter(_.nonEmpty).map(m => s"""<div class="alert ok">$m</div>""").getOrElse("") +
                    err.filter(_.nonEmpty).map(e => s"""<div class="alert err">$e</div>""").getOrElse("")
        val base = Map(
            "ROLE_CLASS" -> s"role-$role",
            "ROLE_LABEL" -> (if role == "admin" then "Admin" else "Guest (Hanya Lihat)"),
            "USERNAME"   -> userOf(req, role),
            "NOTIF"      -> notif
        ) ++ data
        val tpl  = Using.resource(scala.io.Source.fromFile(s"public/$file", "UTF-8"))(_.mkString)
        val html = base.foldLeft(tpl) { case (acc, (k, v)) => acc.replace(s"{{$k}}", v) }
        cask.Response(html, 200, Seq("Content-Type" -> "text/html; charset=utf-8"))

    private def buildRowsBin(bins: List[BinGudang], aktif: List[BalData]): String =
        if bins.isEmpty then emptyRow(4, "Belum ada data bin.")
        else bins.map { b =>
            val balDiBin = aktif.filter(_.binId == b.id)
            val terisi   = Sistembalbako.hitungtberat(balDiBin)
            val sisa     = (b.kapasitas - terisi).max(0.0)
            s"<tr><td><strong>${b.id}</strong></td><td>${balDiBin.size} bal</td><td>${fmtKg(terisi)} / ${fmtKg(b.kapasitas)}</td><td>${fmtKg(sisa)}</td></tr>"
        }.mkString

    @cask.get("/style.css")
    def css() =
        val isi = Using.resource(scala.io.Source.fromFile("public/style.css", "UTF-8"))(_.mkString)
        cask.Response(isi, 200, Seq("Content-Type" -> "text/css; charset=utf-8"))

    @cask.get("/img/:nama")
    def serveImg(nama: String) =
        val path = java.nio.file.Paths.get("public", "img", nama).normalize()
        if !path.startsWith(java.nio.file.Paths.get("public", "img")) || !java.nio.file.Files.exists(path) then
            cask.Response(Array.emptyByteArray, 404)
        else
            val mime =
                if nama.toLowerCase.endsWith(".png") then "image/png"
                else if nama.toLowerCase.endsWith(".webp") then "image/webp"
                else "image/jpeg"
            cask.Response(java.nio.file.Files.readAllBytes(path), 200, Seq("Content-Type" -> mime))

    @cask.get("/")
    def home(req: cask.Request) = if roleOf(req).isDefined then go("/dashboard") else go("/login")

    @cask.get("/login")
    def loginPage(req: cask.Request, msg: Option[String] = None, err: Option[String] = None) =
        renderHtml("login.html", "guest", req, msg = msg, err = err)

    @cask.post("/login")
    def doLogin(req: cask.Request) =
        val f = params(req.text())
        if f.get("mode").contains("guest") then
            go("/dashboard", Seq(cask.Cookie("role", "guest", path = "/"), cask.Cookie("username", "Guest", path = "/")))
        else
            val user = f.getOrElse("user", "")
            val pass = f.getOrElse("pass", "")
            Database.cekLogin(user, pass) match
                case Some(role) =>
                    go("/dashboard", Seq(cask.Cookie("role", role, path = "/"), cask.Cookie("username", user, path = "/")))
                case None =>
                    go("/login?err=" + enc("Nama pengguna atau kata sandi salah!"))

    @cask.get("/logout")
    def logout() = go(
        "/login",
        Seq(
            cask.Cookie("role", "", path = "/", expires = Instant.EPOCH),
            cask.Cookie("username", "", path = "/", expires = Instant.EPOCH)
        )
    )

    @cask.get("/dashboard")
    def dashboard(req: cask.Request, msg: Option[String] = None, err: Option[String] = None) = roleOf(req).fold(go("/login")) { role =>
        val semuaBal        = Database.semuaBal()
        val aktif           = semuaBal.filter(_.status == "Belum Dikirim")
        val siapGilingAktif = aktif.filter(_.tindakan == "Siap Giling")
        val bins            = Database.semuaBin()
        val perGrd          = aktif.groupBy(_.grade)
        val perTind         = aktif.groupBy(_.tindakan)

        val rowsGrade = Sistembalbako.daftarGradeSNI.map { case (g, ket) =>
            val items     = perGrd.getOrElse(g, Nil)
            val siapCount = items.count(_.tindakan == "Siap Giling")
            val berat     = Sistembalbako.hitungtberat(items)
            val nilai     = Sistembalbako.hitungnilai(items, Sistembalbako.hargapgrade)
            s"<tr><td><strong>$g</strong></td><td>$ket</td><td>${items.size} bal</td><td>$siapCount bal</td><td>${fmtKg(berat)}</td><td>${rupiah(nilai)}</td></tr>"
        }.mkString

        val listTindakan = List("Siap Giling", "Jemur", "Oven").map { t =>
            val items = perTind.getOrElse(t, Nil)
            s"<li><span><strong>$t</strong></span><span>${items.size} bal (${fmtKg(Sistembalbako.hitungtberat(items))})</span></li>"
        }.mkString

        renderHtml("dashboard.html", role, req, Map(
            "TOTAL_BAL"       -> s"${aktif.size} Bal",
            "TOTAL_BERAT"     -> fmtKg(Sistembalbako.hitungtberat(aktif)),
            "BAL_SIAP_GILING" -> s"${siapGilingAktif.size} Bal (${fmtKg(Sistembalbako.beratSiapKirimDiBin(bins, semuaBal))})",
            "TOTAL_NILAI"     -> rupiah(Sistembalbako.hitungnilai(aktif, Sistembalbako.hargapgrade)),
            "ROWS_GRADE"      -> rowsGrade,
            "LIST_TINDAKAN"   -> listTindakan
        ), msg, err)
    }

    @cask.get("/grading")
    def grading(req: cask.Request, msg: Option[String] = None, err: Option[String] = None) = roleOf(req).fold(go("/login")) { role =>
        val optBin = Database.semuaBin().map(b => s"""<option value="${b.id}">Bin ${b.id} (Kapasitas ${fmtKg(b.kapasitas)})</option>""").mkString
        val aktifGrading = Database.semuaBal().filter(_.status == "Belum Dikirim")
        val rows =
            if aktifGrading.isEmpty then emptyRow(8, "Belum ada bal aktif di gudang.")
            else aktifGrading.map { b =>
                s"<tr><td>${b.id}</td><td>${b.asal}</td><td>${b.posisiDaun}</td><td>${b.beratAwal} kg</td><td>${b.kadarAir}%</td><td><strong>${b.grade}</strong></td><td>${b.tindakan}</td><td><strong>${b.beratAkhir} kg</strong></td></tr>"
            }.mkString
        renderHtml("grading.html", role, req, Map("OPT_BIN" -> optBin, "ROWS_GRADING" -> rows), msg, err)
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
                        go("/grading?msg=" + enc(s"Bal ${bal.id} (${bal.grade} - ${bal.tindakan}) tersimpan di Bin ${bal.binId}!"))

    @cask.get("/inventaris")
    def inventaris(
        req: cask.Request,
        q: Option[String] = None,
        grade: Option[String] = None,
        status: Option[String] = None,
        msg: Option[String] = None,
        err: Option[String] = None
    ) = roleOf(req).fold(go("/login")) { role =>
        val cari   = q.getOrElse("").trim
        val cariLc = cari.toLowerCase
        val grd    = grade.getOrElse("ALL")
        val stFilt = status.getOrElse("ALL")

        val semuaBal = Database.semuaBal()
        val aktif    = semuaBal.filter(_.status == "Belum Dikirim")
        val bins     = Database.semuaBin()

        val hasil = Sistembalbako.saringbal(
            semuaBal,
            b =>
                (cariLc.isEmpty || b.id.toLowerCase.contains(cariLc) || b.asal.toLowerCase.contains(cariLc)) &&
                (grd == "ALL" || b.grade == grd) &&
                (stFilt == "ALL" || b.status == stFilt)
        )

        val rows =
            if hasil.isEmpty then emptyRow(9, "Tidak ada data bal yang cocok dengan filter.")
            else hasil.map { b =>
                s"<tr><td><strong>${b.id}</strong></td><td>${b.asal}</td><td>${b.posisiDaun}</td><td>${b.grade}</td><td>${fmtKg(b.beratAkhir)}</td><td>${b.kadarAir}%</td><td>${b.binId}</td><td>${b.tindakan}</td><td>${b.status}</td></tr>"
            }.mkString

        renderHtml("inventaris.html", role, req, Map(
            "CARI"                -> cari,
            "SEL_GRADE_ALL"       -> sel(grd, "ALL"),
            "SEL_GRADE_T"         -> sel(grd, "Grade T"),
            "SEL_GRADE_B"         -> sel(grd, "Grade B"),
            "SEL_GRADE_C"         -> sel(grd, "Grade C"),
            "SEL_GRADE_X"         -> sel(grd, "Grade X"),
            "SEL_GRADE_P"         -> sel(grd, "Grade P"),
            "SEL_STATUS_ALL"      -> sel(stFilt, "ALL"),
            "SEL_STATUS_BELUM"    -> sel(stFilt, "Belum Dikirim"),
            "SEL_STATUS_TERKIRIM" -> sel(stFilt, "Terkirim"),
            "ROWS_INVENTARIS"     -> rows,
            "ROWS_BIN_INV"        -> buildRowsBin(bins, aktif)
        ), msg, err)
    }

    @cask.get("/pengiriman")
    def pengiriman(req: cask.Request, msg: Option[String] = None, err: Option[String] = None) = roleOf(req).fold(go("/login")) { role =>
        val siapGiling   = Sistembalbako.balSiapGiling(Database.semuaBal())
        val belumDikirim = siapGiling.filter(_.status == "Belum Dikirim")
        val terkirim     = siapGiling.filter(_.status == "Terkirim")

        val rows =
            if siapGiling.isEmpty then emptyRow(8, "Belum ada bal yang berstatus Siap Giling.")
            else siapGiling.map { b =>
                val nilai = rupiah(b.beratAkhir * Sistembalbako.hargapgrade(b.grade))
                s"<tr><td><strong>${b.id}</strong></td><td>${b.asal}</td><td>${b.posisiDaun}</td><td><strong>${b.grade}</strong></td><td>${fmtKg(b.beratAkhir)}</td><td>${b.binId}</td><td>$nilai</td><td><strong>${b.status}</strong></td></tr>"
            }.mkString

        renderHtml("pengiriman.html", role, req, Map(
            "TOTAL_SIAP_GILING"    -> s"${siapGiling.size} Bal",
            "JUMLAH_BELUM_DIKIRIM" -> s"${belumDikirim.size} Bal (${fmtKg(Sistembalbako.hitungtberat(belumDikirim))})",
            "JUMLAH_TERKIRIM"      -> s"${terkirim.size} Bal (${fmtKg(Sistembalbako.hitungtberat(terkirim))})",
            "ROWS_PENGIRIMAN"      -> rows
        ), msg, err)
    }

    @cask.get("/helper")
    def helper(req: cask.Request, msg: Option[String] = None, err: Option[String] = None) = roleOf(req).fold(go("/login")) { role =>
        renderHtml("helper.html", role, req, msg = msg, err = err)
    }

    @cask.get("/profil")
    def profil(req: cask.Request, msg: Option[String] = None, err: Option[String] = None) = roleOf(req).fold(go("/login")) { role =>
        renderHtml("profil.html", role, req, msg = msg, err = err)
    }

    initialize()