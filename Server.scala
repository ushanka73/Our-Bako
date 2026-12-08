import upickle.default.*

object Server extends cask.MainRoutes:
  override def port: Int =
    sys.env.get("PORT").flatMap(_.toIntOption).getOrElse(8080)

  override def host: String = "0.0.0.0"

  private val jsonHeaders = Seq(
    "Content-Type" -> "application/json; charset=utf-8"
  )

  @cask.get("/")
  def home() =
    cask.Redirect("/static/index.html")

  @cask.staticFiles("/static")
  def staticFiles() = "public"

  @cask.get("/api/health")
  def health() =
    cask.Response(
      data = write(Map("status" -> "ok", "service" -> "our-bako")),
      statusCode = 200,
      headers = jsonHeaders
    )

  @cask.post("/api/proses")
  def proses(request: cask.Request) =
    try
      val daftarBal = read[List[BalBako]](request.text())
      SistemBalBako.validasiSemua(daftarBal) match
        case Left(pesanError) =>
          cask.Response(
            data = write(Map("error" -> pesanError)),
            statusCode = 400,
            headers = jsonHeaders
          )
        case Right(balValid) =>
          val hasil = SistemBalBako.prosesSemua(balValid)
          cask.Response(
            data = write(hasil),
            statusCode = 200,
            headers = jsonHeaders
          )
    catch
      case e: Exception =>
        cask.Response(
          data = write(Map("error" -> s"Format JSON tidak valid: ${e.getMessage}")),
          statusCode = 400,
          headers = jsonHeaders
        )

  override def main(args: Array[String]): Unit =
    println(s"http://localhost:$port")
    super.main(args)

  initialize()
