import { db } from "./db";
import fs from "fs";

function render(view: string) {
  const layout = fs.readFileSync("./views/layout/main.html", "utf8");
  return layout.replace("{{content}}", view);
}

Bun.serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);
    const method = req.method;

    // ==================== 1. DASHBOARD STATISTIK (Hal. 21 & 25) ====================
    if (url.pathname == "/") {
      const [mRows]: any = await db.query("SELECT COUNT(*) as total FROM mahasiswa");
      const [jRows]: any = await db.query("SELECT COUNT(*) as total FROM jurusan");
      
      let view = fs.readFileSync("./views/dashboard/index.html", "utf8");
      view = view.replace("{{total_mahasiswa}}", mRows[0].total)
                 .replace("{{total_jurusan}}", jRows[0].total);
                 
      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // ==================== 2. LIST MAHASISWA JOIN (Hal. 21 & 24) ====================
    if (url.pathname == "/mahasiswa") {
      const [rows]: any = await db.query(`
        SELECT 
          mahasiswa.id, 
          mahasiswa.nama, 
          jurusan.nama_jurusan, 
          mahasiswa.angkatan 
        FROM mahasiswa 
        LEFT JOIN jurusan ON mahasiswa.jurusan_id = jurusan.id
      `);
      
      let table = "";
      rows.forEach((m: any) => {
        table += `
          <tr>
            <td class="p-2">${m.id}</td>
            <td class="p-2">${m.nama}</td>
            <td class="p-2">${m.nama_jurusan || 'Belum Pilih Jurusan'}</td>
            <td class="p-2">${m.angkatan}</td>
            <td class="p-2">
              <a href="/mahasiswa/edit/${m.id}" class="text-blue-500">Edit</a>
              <a href="/mahasiswa/delete/${m.id}" class="text-red-500 ml-2" onclick="return confirm('Yakin hapus?')">Delete</a>
            </td>
          </tr>`;
      });

      let view = fs.readFileSync("./views/mahasiswa/index.html", "utf8");
      view = view.replace("{{rows}}", table);
      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // ==================== 3. FORM TAMBAH MAHASISWA DROPDOWN (Hal. 24) ====================
    if (url.pathname == "/mahasiswa/create") {
      const [jurustans]: any = await db.query("SELECT * FROM jurusan");
      let options = "";
      jurustans.forEach((j: any) => {
        options += `<option value="${j.id}">${j.nama_jurusan}</option>`;
      });

      let view = fs.readFileSync("./views/mahasiswa/create.html", "utf8");
      view = view.replace("{{jurusan_options}}", options);
      
      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // PROSES SIMPAN MAHASISWA (Hal. 20)
    if (url.pathname == "/mahasiswa/store" && method == "POST") {
      const body = await req.formData();
      await db.query(
        "INSERT INTO mahasiswa (nama, jurusan_id, angkatan) VALUES (?, ?, ?)",
        [body.get("nama"), body.get("jurusan_id"), body.get("angkatan")]
      );
      return Response.redirect("/mahasiswa", 302);
    }

    // FORM EDIT MAHASISWA (Hal. 20)
    if (url.pathname.startsWith("/mahasiswa/edit/")) {
      const id = url.pathname.split("/")[3];
      const [mRows]: any = await db.query("SELECT * FROM mahasiswa WHERE id = ?", [id]);
      const [jRows]: any = await db.query("SELECT * FROM jurusan");
      
      if (mRows.length == 0) return new Response("Not Found", { status: 404 });
      const m = mRows[0];

      let options = "";
      jRows.forEach((j: any) => {
        const selected = j.id == m.jurusan_id ? "selected" : "";
        options += `<option value="${j.id}" ${selected}>${j.nama_jurusan}</option>`;
      });

      let view = fs.readFileSync("./views/mahasiswa/edit.html", "utf8");
      view = view.replace("{{id}}", m.id)
                 .replace("{{nama}}", m.nama)
                 .replace("{{angkatan}}", m.angkatan)
                 .replace("{{jurusan_options}}", options);

      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // PROSES UPDATE MAHASISWA (Hal. 20)
    if (url.pathname.startsWith("/mahasiswa/update/") && method == "POST") {
      const id = url.pathname.split("/")[3];
      const body = await req.formData();
      await db.query(
        "UPDATE mahasiswa SET nama=?, jurusan_id=?, angkatan=? WHERE id=?",
        [body.get("nama"), body.get("jurusan_id"), body.get("angkatan"), id]
      );
      return Response.redirect("/mahasiswa", 302);
    }

    // PROSES DELETE MAHASISWA (Hal. 21)
    if (url.pathname.startsWith("/mahasiswa/delete/")) {
      const id = url.pathname.split("/")[3];
      await db.query("DELETE FROM mahasiswa WHERE id = ?", [id]);
      return Response.redirect("/mahasiswa", 302);
    }

    // ==================== 4. CRUD JURUSAN (Hal. 22-23) ====================
    if (url.pathname == "/jurusan") {
      const [rows]: any = await db.query("SELECT * FROM jurusan");
      let table = "";
      rows.forEach((j: any) => {
        table += `
          <tr>
            <td class="p-2 text-center">${j.id}</td>
            <td class="p-2">${j.nama_jurusan}</td>
            <td class="p-2 text-center">
              <a href="/jurusan/edit/${j.id}" class="text-blue-500">Edit</a>
              <a href="/jurusan/delete/${j.id}" class="text-red-500 ml-2" onclick="return confirm('Yakin?')">Delete</a>
            </td>
          </tr>`;
      });
      let view = fs.readFileSync("./views/jurusan/index.html", "utf8");
      view = view.replace("{{rows}}", table);
      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    if (url.pathname == "/jurusan/create") {
      let view = fs.readFileSync("./views/jurusan/create.html", "utf8");
      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    if (url.pathname == "/jurusan/store" && method == "POST") {
      const body = await req.formData();
      await db.query("INSERT INTO jurusan (nama_jurusan) VALUES (?)", [body.get("nama_jurusan")]);
      return Response.redirect("/jurusan", 302);
    }

    if (url.pathname.startsWith("/jurusan/edit/")) {
      const id = url.pathname.split("/")[3];
      const [rows]: any = await db.query("SELECT * FROM jurusan WHERE id = ?", [id]);
      if (rows.length == 0) return new Response("Not Found", { status: 404 });
      
      let view = fs.readFileSync("./views/jurusan/edit.html", "utf8");
      view = view.replace("{{id}}", rows[0].id).replace("{{nama_jurusan}}", rows[0].nama_jurusan);
      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    if (url.pathname.startsWith("/jurusan/update/") && method == "POST") {
      const id = url.pathname.split("/")[3];
      const body = await req.formData();
      await db.query("UPDATE jurusan SET nama_jurusan = ? WHERE id = ?", [body.get("nama_jurusan"), id]);
      return Response.redirect("/jurusan", 302);
    }

    if (url.pathname.startsWith("/jurusan/delete/")) {
      const id = url.pathname.split("/")[3];
      await db.query("DELETE FROM jurusan WHERE id = ?", [id]);
      return Response.redirect("/jurusan", 302);
    }

    return new Response("Not Found", { status: 404 });
  }
});

console.log("Server Admin Panel Baru Berjalan di http://localhost:3000");