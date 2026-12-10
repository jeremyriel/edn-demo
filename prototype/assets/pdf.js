/* Client-side PDF builders for the prototype (certificate and consent).
   The live site uses mod_customcert and local_edn on the server for the same layouts.
   Copyright 2026 the authors. All rights reserved. */
(function () {
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const css = k => getComputedStyle(document.documentElement).getPropertyValue("--" + k).trim() || "#2f7d32";

  window.EDN_PDF = {
    certificate(opts) {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: "landscape", unit: "in", format: "letter" });
      doc.setProperties({ title: `Certificate ${opts.course}`, subject: "Certificate of completion", author: "Early Discovery Network LLC", creator: "Early Discovery Network" });
      doc.setLanguage && doc.setLanguage("en-US");
      const prim = hex(css("primary")), acc = hex(css("accent")), sec = hex(css("secondary")), ink = hex(css("ink"));
      doc.setFillColor(...prim); doc.rect(0, 0, 11, 8.5, "F");
      doc.setFillColor(255, 255, 255); doc.rect(0.4, 0.4, 10.2, 7.7, "F");
      doc.setDrawColor(...acc); doc.setLineWidth(0.04); doc.rect(0.6, 0.6, 9.8, 7.3);
      doc.setTextColor(...prim); doc.setFont("helvetica", "bold"); doc.setFontSize(30);
      doc.text("CERTIFICATE OF COMPLETION", 5.5, 1.75, { align: "center" });
      doc.setTextColor(...ink); doc.setFont("helvetica", "normal"); doc.setFontSize(14);
      doc.text("Early Discovery Network certifies that", 5.5, 2.5, { align: "center" });
      doc.setFont("helvetica", "bold"); doc.setFontSize(36);
      doc.text(opts.name, 5.5, 3.4, { align: "center" });
      doc.setDrawColor(...acc); doc.setLineWidth(0.05); doc.line(2.6, 3.6, 8.4, 3.6);
      doc.setFont("helvetica", "normal"); doc.setFontSize(14);
      doc.text(`completed ${opts.discipline}: ${opts.course}`, 5.5, 4.2, { align: "center" });
      doc.text("Approved for Gateways to Opportunity and ISBE professional development hours", 5.5, 4.6, { align: "center" });
      doc.setFontSize(11);
      doc.text(`Completed ${opts.date}   |   Certificate ID ${opts.certId}   |   Verify at edn.example/verify`, 5.5, 5.2, { align: "center" });
      doc.text(`Gateways provider number TBD   |   ISBE provider ID TBD`, 5.5, 5.5, { align: "center" });
      doc.setDrawColor(...ink); doc.setLineWidth(0.01); doc.line(3.8, 6.75, 7.2, 6.75);
      doc.text("Director, Early Discovery Network LLC", 5.5, 7.0, { align: "center" });
      doc.setFillColor(...sec); doc.circle(9.3, 6.85, 0.62, "F");
      doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(22);
      doc.text(String(opts.hours.toFixed(1)), 9.3, 6.9, { align: "center" });
      doc.setFontSize(10); doc.text("PD HOURS", 9.3, 7.15, { align: "center" });
      doc.setFillColor(...prim); doc.circle(1.7, 6.85, 0.55, "F");
      doc.setFillColor(...acc); doc.circle(1.7, 6.85, 0.3, "F");
      doc.setTextColor(...ink); doc.setFont("helvetica", "normal"); doc.setFontSize(8);
      doc.text(`Course content copyright ${opts.year} the authors. All rights reserved.`, 5.5, 7.75, { align: "center" });
      return doc;
    },
    /* Learner journal: branded, paginated, with each prompt's lesson context. */
    journal(opts) {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: "in", format: "letter" });
      doc.setProperties({ title: `${opts.course} learning journal`, subject: "Learner reflections", author: opts.name, creator: "Early Discovery Network" });
      const olive = [75, 94, 41], honey = [251, 227, 161], ink = [29, 43, 79], orange = [194, 65, 12], gray = [75, 82, 96];
      const W = 8.5, M = 0.75, TW = W - 2 * M;
      let y = 0, page = 1;
      const header = () => {
        doc.setFillColor(...olive); doc.rect(0, 0, W, 1.15, "F");
        doc.setFillColor(...honey); doc.rect(0, 1.15, W, 0.07, "F");
        doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(18);
        doc.text("My Learning Journal", M, 0.55);
        doc.setFont("helvetica", "normal"); doc.setFontSize(11);
        doc.text(`${opts.discipline}: ${opts.course}`, M, 0.85);
        doc.setTextColor(...ink); y = 1.55;
      };
      const footer = () => {
        doc.setFontSize(8); doc.setTextColor(...gray);
        doc.text(`Early Discovery Network  |  Course content copyright ${opts.year} the authors. All rights reserved.`, M, 10.6);
        doc.text(`Page ${page}`, W - M, 10.6, { align: "right" });
      };
      const need = h => { if (y + h > 10.2) { footer(); doc.addPage(); page++; header(); } };
      header();
      doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.text(opts.name, M, y);
      doc.setFont("helvetica", "normal"); doc.text(`Downloaded ${opts.date}`, W - M, y, { align: "right" }); y += 0.3;
      doc.setFontSize(10); doc.setTextColor(...gray);
      const intro = doc.splitTextToSize("These are your own reflections from the course. Use them to plan activities, talk with a coach or add to your professional portfolio.", TW);
      doc.text(intro, M, y); y += intro.length * 0.18 + 0.2;
      let lastCtx = "";
      opts.entries.forEach(e => {
        if (e.context !== lastCtx) {
          need(0.6);
          doc.setFillColor(...orange); doc.rect(M, y - 0.14, 0.08, 0.2, "F");
          doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...orange);
          doc.text(e.context || "Course", M + 0.16, y); y += 0.3; lastCtx = e.context;
        }
        const q = doc.splitTextToSize(e.label, TW);
        const a = doc.splitTextToSize(e.text || "No answer yet.", TW - 0.2);
        need(q.length * 0.19 + 0.2);
        doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(...ink);
        doc.text(q, M, y); y += q.length * 0.19 + 0.05;
        (e.hint || []).forEach(h => { const hl = doc.splitTextToSize("- " + h, TW - 0.2); need(hl.length * 0.17); doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...gray); doc.text(hl, M + 0.1, y); y += hl.length * 0.17; });
        doc.setTextColor(...ink); y += 0.04;
        doc.setFont("helvetica", e.text ? "normal" : "italic"); doc.setFontSize(10.5);
        a.forEach(line => { need(0.2); doc.text(line, M + 0.2, y); y += 0.19; });
        y += 0.2;
      });
      footer();
      return doc;
    },

    consent(opts) {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: "in", format: "letter" });
      doc.setProperties({ title: `Research consent ${opts.last}, ${opts.first}`, author: "Early Discovery Network LLC" });
      doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text("Research Participation Consent Record", 1, 1);
      doc.setFont("helvetica", "normal"); doc.setFontSize(11);
      const lines = [
        `Study: ${opts.study}`, `Protocol: ${opts.protocol}`, `Consent form version: ${opts.version}`,
        `Participant: ${opts.first} ${opts.last}`, `Username: ${opts.username}`, `Decision: ${opts.decision}`,
        `Signed: ${opts.timestamp}`, `Record ID: ${opts.recordId}`, "", "Consent text shown to the participant:"];
      let y = 1.5; lines.forEach(l => { doc.text(l, 1, y); y += 0.3; });
      doc.setFontSize(10); doc.text(doc.splitTextToSize(opts.text, 6.5), 1, y); y += 2.2;
      doc.setFontSize(11); doc.text("Signature:", 1, y);
      if (opts.signature) doc.addImage(opts.signature, "PNG", 1, y + 0.1, 3, 1);
      doc.line(1, y + 1.15, 4, y + 1.15);
      return doc;
    }
  };
})();
