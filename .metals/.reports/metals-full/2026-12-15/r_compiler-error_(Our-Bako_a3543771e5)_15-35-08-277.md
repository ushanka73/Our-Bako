file:///D:/2%20Kodingan/Our-Bako/main.scala
### java.lang.IndexOutOfBoundsException: -1

occurred in the presentation compiler.

presentation compiler configuration:


action parameters:
offset: 2266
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
    
    def hitungnilai(list: List[BalData], fharga: String => Double): Double = lisr.foldLeft(0.0)((acc, b) => acc + b.beratAkhir * fharga(@@))
    
    
    

```



#### Error stacktrace:

```
scala.collection.LinearSeqOps.apply(LinearSeq.scala:129)
	scala.collection.LinearSeqOps.apply$(LinearSeq.scala:128)
	scala.collection.immutable.List.apply(List.scala:79)
	dotty.tools.dotc.util.Signatures$.applyCallInfo(Signatures.scala:244)
	dotty.tools.dotc.util.Signatures$.computeSignatureHelp(Signatures.scala:101)
	dotty.tools.dotc.util.Signatures$.signatureHelp(Signatures.scala:88)
	dotty.tools.pc.SignatureHelpProvider$.signatureHelp(SignatureHelpProvider.scala:47)
	dotty.tools.pc.ScalaPresentationCompiler.signatureHelp$$anonfun$1(ScalaPresentationCompiler.scala:422)
```
#### Short summary: 

java.lang.IndexOutOfBoundsException: -1