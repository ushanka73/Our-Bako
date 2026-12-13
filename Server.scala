import upickle.default.*

object Server extends cask.MainRoutes:
  override def port: Int =
    sys.env.get("PORT").flatMap(_.toIntOption).getOrElse(8080)

  override def host: String = "0.0.0.0"

  private val jsonHeaders = Seq(
    "Content-Type" -> "application/json; charset=utf-8"
  )

  private def notImplementedResponse(fitur: String) =
    cask.Response(
      data = write(
        Map(
          "status" -> "not_implemented",
          "fitur" -> fitur,
          "error" -> s"Endpoint '$fitur' belum diimplementasikan."
        )
      ),
      statusCode = 501,
      headers = jsonHeaders
    )

  @cask.get("/")
  def home() =
    cask.Redirect("/static/index.html")

  @cask.staticFiles("/static")
  def staticFiles() = "public"

  @cask.get("/api/health")
  def health() =
    cask.Response(
      data = write(
        Map(
          "status" -> "ok",
          "service" -> "our-bako"
        )
      ),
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

  // Endpoint Auth, Profil, Batch Gudang, dan Manajemen User

  @cask.post("/api/auth/login")
  def login(request: cask.Request) =
    val _ = request.text()
    notImplementedResponse("auth.login")

  @cask.post("/api/auth/logout")
  def logout() =
    notImplementedResponse("auth.logout")

  @cask.get("/api/auth/me")
  def currentUser() =
    notImplementedResponse("auth.me")

  @cask.put("/api/profile")
  def updateProfile(request: cask.Request) =
    val _ = request.text()
    notImplementedResponse("profile.update")

  @cask.get("/api/batches")
  def listBatches() =
    notImplementedResponse("batches.list")

  @cask.post("/api/batches")
  def saveBatch(request: cask.Request) =
    val _ = request.text()
    notImplementedResponse("batches.save")

  @cask.delete("/api/batches/:id")
  def deleteBatch(id: Long) =
    val _ = id
    notImplementedResponse("batches.delete")

  @cask.get("/api/users")
  def listUsers() =
    notImplementedResponse("users.list")

  @cask.post("/api/users")
  def createUser(request: cask.Request) =
    val _ = request.text()
    notImplementedResponse("users.create")

  @cask.put("/api/users/:id/role")
  def updateUserRole(id: Long, request: cask.Request) =
    val _ = (id, request.text())
    notImplementedResponse("users.updateRole")

  override def main(args: Array[String]): Unit =
    Database.init()
    println(s"http://localhost:$port")
    super.main(args)

  initialize()
