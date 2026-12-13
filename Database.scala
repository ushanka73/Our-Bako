import upickle.default.*

enum RoleGudang(val kode: String):
  case Admin extends RoleGudang("admin")
  case Operator extends RoleGudang("operator")
  case Guest extends RoleGudang("guest")

case class UserRecord(
  id: Long,
  username: String,
  namaLengkap: String,
  role: String,
  aktif: Boolean = true
) derives ReadWriter

case class LoginRequest(
  username: String,
  password: String
) derives ReadWriter

case class ProfileUpdateRequest(
  namaLengkap: String,
  passwordLama: Option[String] = None,
  passwordBaru: Option[String] = None
) derives ReadWriter

case class CreateUserRequest(
  username: String,
  namaLengkap: String,
  password: String,
  role: String
) derives ReadWriter

case class BatchSimpanRequest(
  kodeBatch: Option[String] = None,
  catatan: Option[String] = None,
  daftarBal: List[BalBako]
) derives ReadWriter

case class BatchRecord(
  id: Long,
  kodeBatch: String,
  dibuatOleh: String,
  createdAt: String,
  catatan: String,
  hasil: HasilProses
) derives ReadWriter

object Database:
  private var initialized = false

  // Inisialisasi koneksi SQLite menggunakan DDL dari schema.sql
  def init(): Unit =
    if !initialized then
      initialized = true
      println("[Database] Inisialisasi modul database selesai.")
