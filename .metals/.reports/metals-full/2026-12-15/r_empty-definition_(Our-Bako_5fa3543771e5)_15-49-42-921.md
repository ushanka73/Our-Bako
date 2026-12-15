error id: file:///D:/2%20Kodingan/Our-Bako/main.scala:hitungTotalBerat.
file:///D:/2%20Kodingan/Our-Bako/main.scala
empty definition using pc, found symbol in pc: hitungTotalBerat.
empty definition using semanticdb
empty definition using fallback
non-local guesses:
	 -LogikaBako.hitungTotalBerat.
	 -LogikaBako.hitungTotalBerat#
	 -LogikaBako.hitungTotalBerat().
	 -scala/Predef.LogikaBako.hitungTotalBerat.
	 -scala/Predef.LogikaBako.hitungTotalBerat#
	 -scala/Predef.LogikaBako.hitungTotalBerat().
offset: 6801
uri: file:///D:/2%20Kodingan/Our-Bako/main.scala
text:
```scala
//> using scala 3.3.4
//> using dep com.lihaoyi::cask:0.11.3
//> using dep org.xerial:sqlite-jdbc:3.47.1.0

import scala.annotation.tailrec
import scala.util.{Try, Using}
import java.net.{URLDecoder, URLEncoder}
import java.time.Instant

object Sistembalbako: 
    def tentgrade(posdaun: String): String = posdaun.trim.toLowerCase match
        case "Bawah" => "Grade C"
        case "Tengah" => "Grade B"
        case "Atas" => "Grade A"
        case _ => "Grade Kosong"

    def lossrateferment(grade: String): Double = grade match
        case "Grade A" => 0.15
        case "Grade B" => 0.12
        case "Grade C" => 0.10
        case _ => 0.20

    val ambilkadarair: Balbako => Double = _.kadarair

    val tentindakan: Double => String = kadar => 
        if kadar > 18.0 then "Jemur"
        else if kadar < 12.0 then "Oven"
        else "Siap Giling"
    val tindakan: Balbako => String = ambilkadarair andThen tnetindakan

    def prosrsbal(b: Balbako, asal: String, binId: String): Either[String, BalData] =
        if b.id.trim.isEmpty then Left("ID Tidak Boleh Kosong")
        else if b.berat <= 0 then Left("Berat idak Boleh 0")
        else if b.kadarair < 0 || b.kadaraair > 100 then Left("Kadar Air Tidak valid")
        else
            val grade = tentgrade(b.posdaun)
            val lossRate = lossrateferment(grade)
            val tindakan = tentindakan(b.kadarair)
            val beratAkhir = b.berat * (1 - lossRate)
            val status = tindakan match
                case "Jemur" => "Proses Jemur"
                case "Oven" => "Proses Oven"
                case _ => "Siap Giling"
            Right(BalData(b.id, b.berat, b.kadarair, grade, lossRate, tindakan, beratAkhir, asal, binId, Instant.now()))

    @tailrec
    def hitungtberat(list: List[BalData], acc: Double = 0.0): Double = list match
        case Nil => acc
        case head :: tail => hitungtberat(tail, acc + head.beratAkhir)
    
    val hargapgrade: String => double =
        case "Grade A" => 135000.0
        case "Grade B" => 105000.0
        case _ => 75000.0
    
    def hitungnilai(list: List[BalData], fharga: String => Double): Double = list.foldLeft(0.0)((acc, b) => acc + b.beratAkhir * fharga(b.grade))

    def saringbal(list: List[BalData], predikat: BalData => Boolean): List[BalData] = list.filter(predikat)

    def adalahBinAman(bin: BinGudang): Boolean = bin.suhu >= 25.0 && bin.suhu <= 30.0 && bin.kelembapan >= 65 && bin.kelembapan <= 75

    def beratGradeABinAman(bins: List[BinGudang], balList: List[BalData]): Double = bins.filter(adalahBinAman)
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
        val tpl  = Using.resource(scala.io.Source.fromFile(s"html/$file", "UTF-8"))(_.mkString)
        val html = base.foldLeft(tpl) { case (acc, (k, v)) => acc.replace(s"{{$k}}", v) }
        cask.Response(html, 200, Seq("Content-Type" -> "text/html; charset=utf-8"))

    @cask.get("/style.css")
    def css() =
        val isi = Using.resource(scala.io.Source.fromFile("style.css", "UTF-8"))(_.mkString)
        cask.Response(isi, 200, Seq("Content-Type" -> "text/css; charset=utf-8"))

    // --- LOGIN & LOGOUT ---
    @cask.get("/")
    def home(req: cask.Request) = if roleOf(req).isDefined then go("/dashboard") else go("/login")

    @cask.get("/login")
    def loginPage(req: cask.Request) = renderHtml("login.html", "guest", req)

    @cask.post("/login")
    def doLogin(req: cask.Request) =
        val f = params(req.text())
        if f.get("mode").contains("guest") then go("/dashboard", Seq(cask.Cookie("role", "guest", path = "/")))
        else if f.get("user").contains("admin") && f.get("pass").contains("admin123") then go("/dashboard", Seq(cask.Cookie("role", "admin", path = "/")))
        else go("/login?err=" + enc("Login gagal! Gunakan admin / admin123"))

    @cask.get("/logout")
    def logout() = go("/login", Seq(cask.Cookie("role", "", path = "/", expires = Instant.EPOCH)))

    // --- DASHBOARD ---
    @cask.get("/dashboard")
    def dashboard(req: cask.Request) = roleOf(req).fold(go("/login")) { role =>
        val aktif   = Database.semuaBal().filter(_.status != "Terkirim")
        val bins    = Database.semuaBin()
        val pesanan = Database.semuaPesanan()
        val perGrd  = aktif.groupBy(_.grade)

        val listGrade = List("Grade A", "Grade B", "Grade C")
            .map(g => s"<li><strong>$g:</strong> ${perGrd.getOrElse(g, Nil).size} bal</li>").mkString
        val rowsBin = bins.map { b =>
            val isi = fmtKg(LogikaBako.hitungTotalBerat(aktif.filter(_.binId == b.id)))
            val st  = if LogikaBako.adalahBinAman(b) then "Aman" else "Pantau" 
            s"<tr><td>${b.id}</td><td>$isi / ${b.kapasitas} kg</td><td>${b.suhu}°C</td><td>${b.kelembapan}%</td><td>$st</td></tr>"
            }.mkString

    renderHtml("dashboard.html", role, req, Map(
      "TOTAL_BAL"     -> s"${aktif.size} Bal",
      "TOTAL_BERAT"   -> fmtKg(LogikaBako.hitungTotalBer@@at(aktif)),
      "GRADE_A_AMAN"  -> fmtKg(LogikaBako.beratGradeABinAman(bins, aktif)),
      "TOTAL_PESANAN" -> s"${pesanan.size} Pesanan",
      "LIST_GRADE"    -> listGrade,
      "ROWS_BIN"      -> rowsBin
    ))
  }
```


#### Short summary: 

empty definition using pc, found symbol in pc: hitungTotalBerat.