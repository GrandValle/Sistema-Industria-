import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface RelatorioConfig {
  titulo: string;
  subtitulo: string;
  colunas: string[];
  linhas: any[][];
  assinatura: "NILSON" | "VLADMIR";

  orientacao?: "portrait" | "landscape";
}

const carregarImagem = (url: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = url;
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
  });
};

export async function gerarRelatorioPDF({ 
  titulo, 
  subtitulo, 
  colunas, 
  linhas, 
  assinatura,
  orientacao = 'portrait' 
}: RelatorioConfig) {
  
  const doc = new jsPDF({ orientation: orientacao });
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight(); // Pega a altura total da folha

  // --- CABEÇALHO (DESIGN PREMIUM) ---
  try {
    const imgLogo = await carregarImagem('/logo/grandvalle.png');
    doc.addImage(imgLogo, 'PNG', pageWidth - 55, 12, 40, 18);
  } catch (e) {
    console.error("Logo não encontrada");
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42); 
  doc.text("GRANDVALLE", margin, 20);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139); 
  doc.text("SISTEMA DE GESTÃO DA QUALIDADE", margin, 25);
  
  doc.setDrawColor(30, 64, 175); 
  doc.setLineWidth(0.5);
  doc.line(margin, 30, pageWidth - margin, 30);

  // --- CAIXA DE INFORMAÇÕES ---
  doc.setFillColor(248, 250, 252); 
  doc.setDrawColor(226, 232, 240); 
  doc.setLineWidth(0.1);
  doc.rect(margin, 35, pageWidth - (margin * 2), 22, 'FD'); 

  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42); 
  doc.text(titulo.toUpperCase(), margin + 4, 43);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); 
  doc.text(`Parâmetros de Filtro: ${subtitulo}`, margin + 4, 49);
  doc.text(`Data de Emissão: ${new Date().toLocaleString('pt-BR')}`, margin + 4, 54);

  // --- TABELA DE DADOS ---
  autoTable(doc, {
    startY: 62,
    head: [colunas],
    body: linhas,
    theme: 'grid',
    headStyles: { 
      fillColor: [15, 23, 42], 
      textColor: 255, 
      fontSize: 8, 
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    bodyStyles: { 
      fontSize: 7.5, 
      cellPadding: 3, 
      textColor: [51, 65, 85], 
      valign: 'middle', 
      lineColor: [226, 232, 240], 
      lineWidth: 0.1
    },
    alternateRowStyles: { 
      fillColor: [248, 250, 252] 
    },
    margin: { left: margin, right: margin, bottom: 20 }, // Margem inferior para não encostar no rodapé
    didParseCell: (data) => {
        if (data.section === 'body') {
            data.cell.styles.halign = 'center';
        }
    }
  });

  // --- BLOCO DE ASSINATURA ---
  //@ts-ignore
  let finalY = doc.lastAutoTable.finalY + 5; // 🚀 Agora apenas 5px abaixo da última linha

  // Cálculo de segurança: assinatura + cargo ocupam cerca de 30px
  // Se finalY + 30px ultrapassar o fim da página (com folga para o rodapé), pula.
  if (finalY + 30 > pageHeight - 15) {
    doc.addPage();
    finalY = 30;
  }

  try {
    const caminhoAssinatura = assinatura === 'VLADMIR' ? '/ass/vladmir.png' : '/ass/nilson.png';
    const imgAssinatura = await carregarImagem(caminhoAssinatura);
    
    const assX = margin; 
    doc.addImage(imgAssinatura, 'PNG', assX + 5, finalY, 35, 15);
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.setDrawColor(148, 163, 184); 
    doc.setLineWidth(0.5);
    doc.line(assX, finalY + 16, assX + 60, finalY + 16); 
    
    const cargo = assinatura === 'VLADMIR' ? 'VLADMIR - BIÓLOGO' : 'NILSON - GERENTE DE PRODUÇÃO';
    doc.text(cargo, assX, finalY + 21);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text("ASSINATURA DIGITAL", assX, finalY + 25);

  } catch (error) {
    doc.setFontSize(9);
    doc.text("___________________________________", margin, finalY + 15);
    doc.text("Assinatura do Responsável", margin, finalY + 20);
  }

  // --- NUMERAÇÃO DE PÁGINAS ---
  const pageCount = doc.internal.pages.length - 1;
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.text(
      `Página ${i} de ${pageCount} - GrandValle Indústria`,
      pageWidth / 2,
      pageHeight - 7,
      { align: 'center' }
    );
  }

  return doc.output('blob');
}