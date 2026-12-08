//> using scala 3.3.4
//> using dep com.lihaoyi::cask:0.11.3
//> using dep com.lihaoyi::upickle:4.4.3

import scala.annotation.tailrec
import upickle.default.*

case class BalBako(
  id: String,
  berat: Double,
  kadarair: Double,
  posisidaun: String
) derives ReadWriter

case class BalGiling(
  id: String,
  beratawal: Double,
  kadarair: Double,
  posisidaun: String,
  grade: String,
  lossrate: Double,
  estimasiberatakhir: Double,
  tindakan: String
) derives ReadWriter

case class HasilProses(
  daftarBalGiling: List[BalGiling],
  infoLengkap: List[String],
  balIdeal: List[String],
  jumlahBal: Int,
  totalBeratAwal: Double,
  totalBeratAkhir: Double,
  totalSusut: Double,
  jumlahSiapDigiling: Int,
  jumlahPerluPenjemuran: Int,
  jumlahPerluOven: Int
) derives ReadWriter

object SistemBalBako {
  def tentukanGrade(posisiDaun: String): String = posisiDaun.trim.toLowerCase match
    case "bawah"  => "Grade C"
    case "tengah" => "Grade B"
    case "atas"   => "Grade A"
    case _        => "Tidak Ada Grade"

  def lossRateFermentasi(grade: String): Double = grade match
    case "Grade A" => 0.15
    case "Grade B" => 0.12
    case "Grade C" => 0.10
    case _         => 0.20

  val ambilKadarAir: BalBako => Double = _.kadarair

  val tentukanTindakan: Double => String = kadar =>
    if kadar > 18.0 then "Diperlukan Penjemuran"
    else if kadar < 12.0 then "Diperlukan proses oven"
    else "Siap digiling"

  val tindakanGudang: BalBako => String = ambilKadarAir andThen tentukanTindakan

  def ambilInfoBal(bal: BalBako, formatter: BalBako => String): String =
    formatter(bal)

  def ambilBalIdeal(balList: List[BalBako]): List[String] =
    balList
      .filter(b => b.kadarair >= 12.0 && b.kadarair <= 18.0)
      .map(b => s"Bal ${b.id} (${b.berat} kg) siap digiling")

  @tailrec
  def hitungTotalEstimasiBerat(balList: List[BalGiling], accumulator: Double): Double =
    if balList.isEmpty then accumulator
    else hitungTotalEstimasiBerat(balList.tail, accumulator + balList.head.estimasiberatakhir)

  @tailrec
  def hitungTotalBeratAwal(balList: List[BalBako], accumulator: Double): Double =
    if balList.isEmpty then accumulator
    else hitungTotalBeratAwal(balList.tail, accumulator + balList.head.berat)

  def validasiBal(bal: BalBako): Either[String, BalBako] =
    val idBersih = bal.id.trim
    val posisiBersih = bal.posisidaun.trim.toLowerCase
    if idBersih.isEmpty then Left("ID Bal tidak boleh kosong.")
    else if bal.berat <= 0 then Left(s"Berat awal untuk bal '$idBersih' harus lebih dari 0 kg.")
    else if bal.kadarair < 0 || bal.kadarair > 100 then Left(s"Kadar air untuk bal '$idBersih' harus antara 0% sampai 100%.")
    else Right(bal.copy(id = idBersih, posisidaun = posisiBersih))

  def validasiSemua(balList: List[BalBako]): Either[String, List[BalBako]] =
    if balList.isEmpty then Left("Daftar bal masih kosong. Tambahkan minimal 1 bal terlebih dahulu.")
    else
      balList.foldRight[Either[String, List[BalBako]]](Right(Nil)) { (bal, acc) =>
        for
          b <- validasiBal(bal)
          rest <- acc
        yield b :: rest
      }

  def prosesSemua(daftarBalMasuk: List[BalBako]): HasilProses =
    val infoLengkap = daftarBalMasuk.map(bal =>
      ambilInfoBal(
        bal,
        b => s"ID: ${b.id} / Posisi: ${b.posisidaun} / Grade: ${tentukanGrade(b.posisidaun)}"
      )
    )

    val balIdeal = ambilBalIdeal(daftarBalMasuk)

    val daftarBalGiling: List[BalGiling] = daftarBalMasuk.map { b =>
      val grade = tentukanGrade(b.posisidaun)
      val loss = lossRateFermentasi(grade)
      val estimasi = b.berat * (1.0 - loss)
      BalGiling(
        id = b.id,
        beratawal = b.berat,
        kadarair = b.kadarair,
        posisidaun = b.posisidaun,
        grade = grade,
        lossrate = loss,
        estimasiberatakhir = estimasi,
        tindakan = tindakanGudang(b)
      )
    }

    val totalBeratAwal = hitungTotalBeratAwal(daftarBalMasuk, 0.0)
    val totalBeratAkhir = hitungTotalEstimasiBerat(daftarBalGiling, 0.0)
    val totalSusut = totalBeratAwal - totalBeratAkhir

    HasilProses(
      daftarBalGiling = daftarBalGiling,
      infoLengkap = infoLengkap,
      balIdeal = balIdeal,
      jumlahBal = daftarBalMasuk.size,
      totalBeratAwal = totalBeratAwal,
      totalBeratAkhir = totalBeratAkhir,
      totalSusut = totalSusut,
      jumlahSiapDigiling = daftarBalGiling.count(_.tindakan == "Siap digiling"),
      jumlahPerluPenjemuran = daftarBalGiling.count(_.tindakan == "Diperlukan Penjemuran"),
      jumlahPerluOven = daftarBalGiling.count(_.tindakan == "Diperlukan proses oven")
    )
}
