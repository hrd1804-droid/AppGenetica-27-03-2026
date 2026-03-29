/* ============================================================
   GenoMatrix Pro — tratado.js
   Módulo: "Omnis Drosophila: El Tratado Definitivo"
   Redacción académica de nivel Cambridge/FlyBase
   Motor: renderizado dinámico + KaTeX + buscador interno
   ============================================================ */

'use strict';

// ─── CONTENIDO DEL TRATADO ────────────────────────────────────
// Cada sección es un objeto con id, título y HTML narrativo.
const TRATADO_SECCIONES = [

  // ══════════════════════════════════════════════════════
  // I. EL ORGANISMO MODELO Y SU CONTEXTO EVOLUTIVO
  // ══════════════════════════════════════════════════════
  {
    id: 'seccion-I',
    numero: 'I',
    titulo: 'El Organismo Modelo y su Contexto Evolutivo',
    contenido: `
      <p class="tratado-p">
        <em>Drosophila melanogaster</em>, la mosca de la fruta de cuerpo pequeño y ojos de un rojo rubí característico, ocupa
        un lugar singular en la historia de la biología. Su nombre evoca la imagen de la «amante del rocío» —del griego
        <em>drósos</em>, rocío, y <em>phílos</em>, amante— aunque la especie es, en rigor, una consumidora oportunista de
        levaduras en fermentación, no de fruta per se. Clasificada taxonómicamente dentro del orden Diptera, familia
        Drosophilidae y género <em>Drosophila</em> (Meigen, 1830), la especie <em>melanogaster</em> —del griego «vientre negro»—
        es cosmopolita por antonomasia: originaria de África subsahariana, su dispersión hacia el resto del planeta siguió
        fielmente la expansión de la agricultura humana y el comercio de frutas hace aproximadamente diez mil años, convirtiéndola
        en un commensal del <em>Homo sapiens</em> sin precedentes en el reino animal.
      </p>
      <p class="tratado-p">
        Fue Thomas Hunt Morgan, en el Columbia University Fly Room entre 1908 y 1915, quien transformó este díptero curioso en
        el primer gran organismo modelo de la genética formal. Morgan y su grupo —entre quienes destacaban Alfred Sturtevant,
        Calvin Bridges y Hermann Muller— descubrieron y documentaron la herencia ligada al sexo, el ligamiento génico, la
        recombinación genética y la base cromosomal de la herencia, todo ello utilizando exclusivamente <em>D. melanogaster</em>.
        Los fundamentos conceptuales que edificaron siguen siendo la columna vertebral de la genética clásica, y el Premio
        Nobel de Fisiología o Medicina fue otorgado a Morgan en 1933 en reconocimiento a su monumental contribución.
      </p>

      <div class="cita-academica">
        <p>«La unidad de herencia, que llamamos gen, ocupa una posición definida en el cromosoma. La distancia entre estos genes
        puede medirse por la frecuencia de entrecruzamiento entre ellos.»</p>
        <footer>— Thomas Hunt Morgan, <em>The Theory of the Gene</em>, 1926</footer>
      </div>

      <h3 class="tratado-subseccion-titulo">Las ventajas biológicas como modelo experimental</h3>
      <p class="tratado-p">
        Las razones por las que <em>D. melanogaster</em> se ha mantenido como organismo predilecto durante más de un siglo son múltiples
        y profundamente entrelazadas con su biología. En primer lugar, su genoma es extraordinariamente compacto: con tan solo
        180 megabases distribuidas en cuatro pares de cromosomas, codifica aproximadamente 13.600 genes, una décima parte de los que
        contiene el genoma humano. Esta economía genómica facilita la manipulación experimental y reduce la redundancia funcional,
        lo que hace que las mutaciones de pérdida de función sean habitualmente penetrantes y observables en el fenotipo.
      </p>
      <p class="tratado-p">
        Segundo, el ciclo biológico de la mosca a 25°C tiene una duración aproximada de diez días desde la postura del huevo hasta
        la emergencia del adulto, permitiendo al investigador generar una nueva generación en menos de dos semanas. A 25°C, una
        sola hembra apareada puede depositar entre cien y doscientos huevos por día durante varias semanas, produciendo descendencias
        estadísticamente robustas para el análisis fenotípico. Esta fecundidad excepcional, combinada con el bajo coste de mantenimiento
        y la sencillez de los medios de cultivo, hace que el presupuesto necesario para mantener centenares de líneas genéticas sea
        drásticamente inferior al requerido por los modelos de mamíferos.
      </p>
      <p class="tratado-p">
        Tercero —y quizá el más fascinante desde el punto de vista citogenético—, los machos de <em>Drosophila</em> carecen completamente
        de recombinación meiótica en sus células germinales. Este fenómeno, conocido como <strong>ausencia de sobrecruzamiento en los
        machos</strong> (<em>male achiasmy</em>), no tiene equivalente en los mamíferos y representa una de las peculiaridades más
        intrigantes del género. Molecularmente, esta ausencia se explica por la falta de la proteína synaptonemal complex central
        durante la meiosis masculina, así como por la ausencia funcional de la maquinaria de resolución de cruces de Holliday.
        Los cromosomas de los espermatocitos de primer orden se alinean y separan correctamente, pero sin ningún intercambio de
        segmentos. Esta propiedad tiene consecuencias experimentales de primer orden: permite construir cromosomas «balanceadores»
        que se transmiten intactos a través de las generaciones masculinas, posibilitando el mantenimiento de alelos letales en
        estado heterocigótico.
      </p>
      <p class="tratado-p">
        Cuarto, la disponibilidad de herramientas genéticas sin paralelo —entre las que destaca el sistema binario GAL4/UAS, las
        líneas deficiencia del Bloomington Drosophila Stock Center (BDSC), los elementos P transponibles, las técnicas CRISPR/Cas9
        adaptadas al díptero y la posibilidad de realizar interferencia de ARN sistémica mediante alimentación— convierte a
        <em>D. melanogaster</em> en una plataforma experimental de versatilidad inigualada. El cuarenta por ciento de los genes
        involucrados en enfermedades humanas tiene un ortólogo funcional en <em>Drosophila</em>, lo que justifica su uso continuado
        como sistema de modelización de patologías tan dispares como la enfermedad de Alzheimer, el síndrome de X frágil, la
        cardiopatía congénita y el cáncer.
      </p>
    `
  },

  // ══════════════════════════════════════════════════════
  // II. CITOGENÉTICA Y ARQUITECTURA GENÓMICA
  // ══════════════════════════════════════════════════════
  {
    id: 'seccion-II',
    numero: 'II',
    titulo: 'Citogenética y Arquitectura Genómica',
    contenido: `
      <p class="tratado-p">
        El cariotipo de <em>Drosophila melanogaster</em> consiste en cuatro pares de cromosomas, numerados del I al IV según
        convención clásica. El cromosoma I corresponde al cromosoma sexual: las hembras poseen dos cromosomas X (XX), mientras que
        los machos presentan un X y un Y (XY). El Y, a diferencia del cromosoma Y humano, no determina el sexo por sí mismo,
        sino que posee información esencial para la fertilidad masculina —especialmente en los genes codificantes de proteínas
        del flagelo espermático— aunque su ausencia no feminiza al individuo, como veremos al examinar el mecanismo molecular
        de determinación del sexo. Los cromosomas II y III son los autosomas grandes, metacéntricos, que contienen la gran
        mayoría de los genes únicos y de copia múltiple del genoma. El cromosoma IV, por su parte, es el célebre «cromosoma
        puntiforme» (<em>dot chromosome</em>): un autosoma minúsculo, con menos de cuatro megabases, cubierto casi en su totalidad
        por heterocromatina constitutiva y que parece haberse mantenido en ese estado durante cientos de millones de años de
        evolución del género.
      </p>

      <h3 class="tratado-subseccion-titulo">Los Cromosomas Politénicos: una ventana al genoma</h3>
      <p class="tratado-p">
        Uno de los instrumentos más poderosos de la genética clásica de <em>Drosophila</em> son los cromosomas politénicos de las
        glándulas salivales larvarias. Durante el tercer estadio larvario, las células de las glándulas salivales sufren un proceso
        de <strong>endorreduplicación</strong>: el DNA se replica una y otra vez sin que las células entren en mitosis, generando
        células crípticas con hasta 1.024 copias del genoma. Las hebras de cromatina resultantes permanecen unidas en
        perfecta alineación parabólica, formando estructuras gigantescas visibles al microscopio óptico convencional. El resultado
        es un cromosoma con un diámetro visual cien veces superior al de un cromosoma mitótico ordinario, en cuya superficie puede
        observarse un patrón heterogéneo de bandas oscuras (denominadas bandas o cromomeros) intercaladas con regiones claras
        denominadas interbandesw. Se estima que el genoma de <em>D. melanogaster</em> presenta aproximadamente 5.000 bandas
        politénicas, cada una de las cuales corresponde, en primera aproximación, a una unidad de transcripción o a un conjunto
        de genes coordinadamente regulados.
      </p>
      <p class="tratado-p">
        El patrón de bandas politénicas constituyó, durante décadas, el mapa citológico de referencia del genoma. Cytólogos como
        Calvin Bridges elaboraron detallados mapas de los cromosomas II, III y X numerando cada banda con nomenclatura alfanumérica
        aún en uso en la literatura contemporánea. Las deleciones cromosómicas, las inversiones y las duplicaciones eran detectables
        directamente por alteraciones en el patrón de bandas, sin necesidad de secuenciación. La presencia de un anillo de
        emparejamiento o de un asa de inversión en un heterocigoto para una inversión cromosómica era diagnóstica de la rearrangement
        con precisión geográfica.
      </p>

      <h3 class="tratado-subseccion-titulo">La Cascada Molecular de Determinación Sexual</h3>
      <p class="tratado-p">
        El sistema de determinación del sexo en <em>Drosophila</em> es fundamentalmente diferente del de los mamíferos y representa
        uno de los procesos mejor caracterizados a nivel molecular en toda la biología. El interruptor inicial no reside en la
        presencia o ausencia del cromosoma Y, sino en la <strong>relación numérica entre los cromosomas X y los juegos de autosomas</strong>,
        denominada índice X:A. Este índice, calculado como el número de cromosomas X dividido por el número de juegos de autosomas,
        actúa como señal primaria que desencadena la cascada de diferenciación sexual. En individuos con índice X:A = 1.0 (XX, 2A),
        el gen <em>Sex-lethal</em> (<em>Sxl</em>), ubicado en el cromosoma X, se activa; en individuos con índice X:A = 0.5 (XY, 2A),
        <em>Sxl</em> permanece inactivo.
      </p>
      <p class="tratado-p">
        Cuando <em>Sxl</em> se expresa en hembras, actúa como regulador de empalme alternativo (<em>alternative splicing</em>) del
        propio ARNm de <em>Sxl</em> —un elegante bucle de autorrefuerzo— y del ARNm del gen <em>transformer</em> (<em>tra</em>). Sin la
        proteína Sxl, el empalme de <em>tra</em> incluye un exón con codón de parada prematuro, produciendo una proteína truncada no
        funcional. Cuando Sxl está presente, ese exón es excluido y se produce una proteína Tra plena y activa. Tra, en colaboración
        con Tra-2, regula a su vez el empalme del gen <em>doublesex</em> (<em>dsx</em>): en hembras, se produce la isoforma DsxF,
        que promueve el desarrollo ovárico y suprime el desarrollo de estructuras masculinas; en machos, la isoforma DsxM ejerce
        la función opuesta. La formulación de la cascada completa puede resumirse esquemáticamente como:
      </p>
      <div class="formula-block">
        <span class="formula-label">Cascada de Determinación Sexual</span>
        <span id="formula-sxl"></span>
      </div>
      <p class="tratado-p">
        Esta cascada ejerce un control jerárquico sobre centenares de genes efectores corriente abajo, regulando desde la morfología
        de las papilas genitales hasta el comportamiento de cortejo. La elegancia del sistema reside en que un único sensor cuantitativo
        —el índice X:A— puede traducirse en un interruptor binario de consecuencias anatómicas, fisiológicas y conductuales tan
        dramáticas como las que distinguen a un macho de una hembra.
      </p>
    `
  },

  // ══════════════════════════════════════════════════════
  // III. MANUAL MAESTRO DE CULTIVO DE LABORATORIO
  // ══════════════════════════════════════════════════════
  {
    id: 'seccion-III',
    numero: 'III',
    titulo: 'Manual Maestro de Cultivo y Laboratorio',
    contenido: `
      <p class="tratado-p">
        El mantenimiento de líneas de <em>Drosophila melanogaster</em> en condiciones de laboratorio requiere una comprensión íntima
        de las necesidades nutritivas, físicas y conductuales del organismo. Aunque la mosca es notoriamente robusta y tolera un
        amplio rango de condiciones ambientales, la calidad del medio de cultivo tiene consecuencias directas sobre la fertilidad,
        la velocidad del desarrollo, la expresión de fenotipos sensibles a la nutrición y la viabilidad de las larvas. Un medio
        óptimo debe proporcionar fuentes de carbohidratos de fácil fermentación, proteínas de alta biodisponibilidad, factores de
        crecimiento derivados de levaduras y agentes que prevengan la proliferación de hongos contaminantes.
      </p>
      <p class="tratado-p">
        La fórmula más popular en laboratorios académicos es la denominada «cornmeal-molasses agar», compuesta esencialmente por
        harina de maíz (como fuente de almidón y fibra), melaza (azúcares de fermentación rápida), levadura de cerveza seca
        inactiva (principal fuente proteica y vitamínica), agar bacteriológico (agente gelificante inerte) y propionato de sodio
        o ácido propiónico como antifúngico primario. El agente <strong>tegosept</strong> (metil 4-hidroxibenzoato, o metilparabeno)
        se añade disuelto en etanol al 95% e incorporado al medio a temperatura superior a 65°C pero inferior a 80°C,
        para evitar su volatilización, y actúa como inhibidor potente del crecimiento de mohos <em>Aspergillus</em> y
        <em>Penicillium</em> que de otro modo colonizarían los tubos en 48 horas. La concentración efectiva de tegosept oscila
        entre 0.5 y 1.5 g/L; concentraciones superiores resultan larvicidas. La levadura adicional viva, espolvoreada sobre la
        superficie del medio solidificado, estimula la oviposición y la alimentación larval mediante señales olfativas de fermentación.
      </p>
      <p class="tratado-p">
        La temperatura de incubación ejerce una influencia determinante sobre todos los parámetros del ciclo de vida. A
        <strong>18°C</strong>, el ciclo completo se extiende a aproximadamente 19 días; a <strong>25°C</strong>, el estándar de
        laboratorio, se completa en 9–10 días; a <strong>29°C</strong>, se reduce a 7 días, pero la fertilidad declina y algunos
        fondos genéticos exhiben fenotipos de estrés térmico. Temperaturas superiores a 31°C son letales para la mayoría de las
        cepas de laboratorio. El rango de 18–25°C es también relevante para la expresión de genes controlados por promotores
        termosensibles, como los utilizados en el sistema TARGET (GAL4 temporal y espacial) mediante el represor GAL80<sup>ts</sup>,
        un poderoso recurso que permite la activación génica en adultos sin los efectos pleiotrópicos del desarrollo.
      </p>

      <table class="ciclo-table">
        <thead>
          <tr>
            <th>Estadio</th>
            <th>Duración (25°C)</th>
            <th>Duración (18°C)</th>
            <th>Características clave</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>Huevo</td><td>~22 h</td><td>~40 h</td><td>Corión, micropilo, sincicio embrionario</td></tr>
          <tr><td>Larva L1</td><td>1 día</td><td>~2.5 días</td><td>Instar inicial, eclosión, alimentación activa</td></tr>
          <tr><td>Larva L2</td><td>1 día</td><td>~2.5 días</td><td>Crecimiento acelerado, aumento de biomasa ×5</td></tr>
          <tr><td>Larva L3</td><td>2 días</td><td>~5 días</td><td>Glándulas salivales maduras, disco imaginales</td></tr>
          <tr><td>Prepupa</td><td>12 h</td><td>~24 h</td><td>Eversión de espiráculo anterior, contracción</td></tr>
          <tr><td>Pupa (P1–P15)</td><td>4.5 días</td><td>~9 días</td><td>Metamorfosis completa, histólisis y histogénesis</td></tr>
          <tr><td>Imago (adulto)</td><td>Longevo</td><td>Longevo</td><td>Eclosión, maduración sexual, cópula</td></tr>
        </tbody>
      </table>

      <h3 class="tratado-subseccion-titulo">La Recolección de Hembras Vírgenes: protocolo crítico</h3>
      <p class="tratado-p">
        En todo experimento de cruce genético de <em>Drosophila</em>, el control del genotipo materno es imprescindible, y esto
        exige la recolección sistemática de <strong>hembras vírgenes</strong>. La fisiología reproductiva de la hembra adulta
        recién emergida impone una ventana temporal crítica: durante las primeras 8 horas post-eclosión —más conservadoramente,
        6 horas en incubadoras a 25°C— las hembras son sexualmente inmaduras y no aceptan al macho. La receptividad sexual se
        desarrolla progresivamente a medida que maduran los oviductos y el cuerpo lúteo ovárico. Una hembra que ha sido
        inseminada almacena el esperma en la espermateca y en las glándulas accesorias durante semanas, siendo capaz de
        fecundar huevos durante toda su vida reproductiva sin volver a copular. Por ello, cualquier contaminación con machos
        —aunque sea breve— invalidaría irremediablemente el diseño del cruce, al mezclar genotipos paternos no deseados con
        el stock planificado.
      </p>
      <p class="tratado-p">
        Para garantizar la virginidad, se vacían completamente los tubos de adultos ya establecidos 16 horas antes del inicio
        del período de recolección. Transcurridas 6–8 horas desde el vaciado, todas las moscas que hayan emergido estará con
        certeza vírgenes. Las hembras vírgenes se distinguen morfológicamente de las maduras por su abdomen de color más claro
        y su menor tamaño relativo, así como por la presencia del meconio —residuo de los tejidos larvales digeridos durante
        la metamorfosis— visible como una mancha oscura en el intestino medio. La recolección debe realizarse bajo anestesia
        con CO₂ o éter dietílico sobre placas de yeso frías, y los individuos deben separarse por sexo con rapidez antes de
        la recuperación del movimiento voluntario.
      </p>
    `
  },

  // ══════════════════════════════════════════════════════
  // IV. CATÁLOGO PROFUNDO DE MUTACIONES Y FENOTIPOS
  // ══════════════════════════════════════════════════════
  {
    id: 'seccion-IV',
    numero: 'IV',
    titulo: 'Catálogo Profundo de Mutaciones y Fenotipos',
    contenido: `
      <p class="tratado-p">
        Las mutaciones que han definido el debate genético durante más de un siglo no son meras curiosidades morfológicas:
        cada una de ellas ha sido la palanca con la que los investigadores han abierto capítulos enteros de la biología
        molecular. El catálogo de mutaciones de <em>Drosophila melanogaster</em>, ampliamente anotado en la base de datos
        FlyBase, contiene más de 35.000 entradas. A continuación se describen en profundidad los alelos más relevantes
        desde el punto de vista didáctico y experimental.
      </p>

      <div class="mutacion-grid" id="mutacion-grid-contenido"></div>

      <h3 class="tratado-subseccion-titulo">Los Genes Homeobox y la Identidad de los Segmentos</h3>
      <p class="tratado-p">
        Entre todas las mutaciones de <em>Drosophila</em>, ninguna ha tenido un impacto conceptual comparable al de los genes
        <em>Homeobox</em> (Hox). Estos genes, que codifican factores de transcripción con un dominio de unión al DNA de 60
        aminoácidos —el homeodominiospecific— actúan como maestros posicionales que determinan la identidad de cada segmento
        del cuerpo durante el desarrollo embrionario y larval. La mutación <em>Antennapedia</em> (<em>Antp</em>), un
        espectacular dominante homeótico, transforma las antenas del adulto en patas protorácicas completamente funcionales.
        Este fenómeno no es el resultado de una simple alteración de la morfogénesis de la antena; es la consecuencia de la
        expresión ectópica del gen <em>Antp</em> en los discos imaginales de la antena, donde normalmente está reprimido.
        Cuando Antp se expresa en el disco de antena, activa el programa transcripcional completo de «identidad de pata», e
        inhibe el programa de «identidad de antena» regulado por los genes <em>homothorax</em> (<em>hth</em>) y
        <em>extradenticle</em> (<em>exd</em>). El resultado es la conversión completa, un homeosis dramática que Morgan llamó
        «mutación de lugar» y que Ed Lewis, Christiane Nüsslein-Volhard y Eric Wieschaus elucidaron molecularmente, recibiendo
        conjuntamente el Premio Nobel en 1995.
      </p>
    `
  },

  // ══════════════════════════════════════════════════════
  // V. LÓGICA AVANZADA DE CRUCES Y MAPEO GENÉTICO
  // ══════════════════════════════════════════════════════
  {
    id: 'seccion-V',
    numero: 'V',
    titulo: 'Lógica Avanzada de Cruces y Mapeo Genético',
    contenido: `
      <p class="tratado-p">
        La teoría del ligamiento génico de Morgan, elaborada conceptualmente entre 1911 y 1916, representó el primer puente
        formal entre la genética mendeliana y la teoría cromosomal de la herencia propuesta por Sutton y Boveri. Cuando dos
        genes se encuentran en el mismo cromosoma —es decir, están <strong>ligados</strong>— sus alelos tienden a transmitirse
        juntos a la descendencia en mayor proporción de la esperada por la segregación independiente. Sin embargo, esta
        tendencia no es absoluta: durante la meiosis, el sobrecruzamiento recíproco entre cromátidas no hermanas de cromosomas
        homólogos puede producir cromosomas recombinantes que portan combinaciones alélicas nuevas, distintas de las configuraciones
        parentales. La frecuencia con que este sobrecruzamiento ocurre entre dos loci es aproximadamente proporcional a la distancia
        física que los separa en el cromosoma, aunque esta proporcionalidad se rompe en regiones de heterocromatina, cerca del
        centrómero o en zonas de invertida estructura cromatínica.
      </p>
      <p class="tratado-p">
        La unidad de distancia genética es el <strong>centiMorgan</strong> (cM), también denominado unidad de mapa (map unit, cM),
        en honor a Thomas H. Morgan. Un centiMorgan equivale a una frecuencia de recombinación del 1% entre dos loci. La distancia
        máxima teórica detectada entre dos genes en el mismo cromosoma, asumiendo que múltiples sobrecruzamientos ocurren con
        igual probabilidad, se aproxima asintóticamente al 50%, valor indistinguible matemáticamente del de dos genes no ligados.
        Esta saturación se produce porque los dobles sobrecruzamientos restauran la combinación parental, cancelando el efecto
        detectable del primero. La fórmula de Haldane para la corrección de distancias de mapa aborda este problema:
      </p>
      <div class="formula-block">
        <span class="formula-label">Función de Mapeo de Haldane</span>
        <span id="formula-haldane"></span>
      </div>

      <h3 class="tratado-subseccion-titulo">El Mapa de Tres Puntos: Lógica y Algoritmo</h3>
      <p class="tratado-p">
        El análisis de tres puntos —también denominado retrocruce trihíbrido— es el método por excelencia para determinar
        simultáneamente el <strong>orden</strong> de tres genes en un cromosoma y las <strong>distancias</strong> entre ellos.
        El cruce parte de un individuo trihíbrido (heterocigoto para los tres loci: AaBbCc) sobrecruzado con el triple
        recesivo correspondiente (aabbcc). En el retrocruce, el fenotipo de cada progenie refleja directamente el genotipo
        del gameto producido por el trihíbrido, ya que el recesivo homocigoto no aporta variación haplotípica. Los gametos
        resultantes pueden clasificarse en ocho clases genotípicas que, en un retrocruce, se corresponden con ocho clases
        fenotípicas distinguibles siempre que las tres mutaciones sean recesivas y muestren dominancia completa frente a la
        cepa silvestre.
      </p>
      <p class="tratado-p">
        La lógica estadística del mapa de tres puntos reposa sobre una premisa biológica fundamental: los <strong>dobles
        recombinantes</strong> (DCO, <em>double crossovers</em>) son siempre la clase menos frecuente, porque la probabilidad
        de dos sobrecruzamientos independientes en regiones adyacentes es el producto de las probabilidades individuales.
        Si la frecuencia de recombinación en la región I es <em>p</em> y en la región II es <em>q</em>, la frecuencia esperada
        de DCO es aproximadamente <em>p × q</em>, siempre menor que cualquiera de los sobrecruzamientos simples. Los dobles
        recombinantes son la clave para determinar el orden de los genes: al comparar el genotipo parental con el genotipo
        DCO, el alelo que «invierte su posición» —que aparece en un contexto cromosómico opuesto al parental— corresponde
        al gen del locus central.
      </p>
      <div class="formula-block">
        <span class="formula-label">Distancias en cM según clases de recombinación</span>
        <span id="formula-distancias"></span>
      </div>

      <h3 class="tratado-subseccion-titulo">Interferencia Cromosómica y el Coeficiente de Coincidencia</h3>
      <p class="tratado-p">
        Cyril Darlington describió en 1937 el fenómeno que Muller ya había intuido una década antes: la ocurrencia de un
        sobrecruzamiento en una región del cromosoma reduce la probabilidad de que ocurra otro sobrecruzamiento en una región
        adyacente. Este fenómeno se denomina <strong>interferencia positiva</strong> y es cuantitativamente prevalente en
        la mayor parte del genoma de los eucariotas superiores. Para cuantificarlo, se calcula el <strong>Coeficiente de
        Coincidencia</strong> (CoC, o simplemente C):
      </p>
      <div class="formula-block">
        <span class="formula-label">Coeficiente de Coincidencia e Interferencia</span>
        <span id="formula-interferencia"></span>
      </div>
      <p class="tratado-p">
        Un valor de C = 1.0 indica que los sobrecruzamientos dobles ocurren con la frecuencia esperada estadísticamente,
        es decir, que los dos sobrecruzamientos son completamente independientes. Un valor de C inferior a 1.0 —y una
        interferencia positiva correspondiente— indica que el primer sobrecruzamiento inhibe al segundo. En el caso límite
        de C = 0, la interferencia es completa: ningún doble sobrecruzamiento puede ocurrir dentro de la distancia estudiada.
        Excepcionalmente, algunos organismos exhiben valores de C superiores a 1.0 (interferencia negativa), donde un
        sobrecruzamiento promueve activamente al siguiente; esto es infrecuente en eucariotas pero ha sido documentado en
        bacteriófagos y en ciertas regiones del genoma de levaduras.
      </p>
      <p class="tratado-p">
        La comprensión de la interferencia tiene implicaciones prácticas directas en la interpretación de datos de cruces.
        Cuando un alumno o investigador calcula distancias de mapa a partir de datos de tres puntos, debe tener presente que
        las distancias calculadas para los segmentos individuales (d₁ y d₂) son aditivas sólo aproximadamente; la distancia
        total real (d₁₋₃) es menor que la suma aritmética d₁ + d₂ en la medida en que los DCO, que contribuirían a aumentar
        artificialmente the distance total percibida, están suprimidos por la interferencia. Este efecto se corrige parcialmente
        mediante la función de Kosambi, que introduce un término de corrección para la interferencia asumiendo su valor a lo
        largo del cromosoma.
      </p>
    `
  },

  // ══════════════════════════════════════════════════════
  // VI. MODELO DE ENFERMEDAD HUMANA
  // ══════════════════════════════════════════════════════
  {
    id: 'seccion-VI',
    numero: 'VI',
    titulo: 'Drosophila como Modelo de Enfermedad Humana',
    contenido: `
      <p class="tratado-p">
        A pesar de la evidente distancia anatómica y evolutiva que nos separa del díptero, a nivel genético
        <em>Drosophila melanogaster</em> es sorprendentemente afín a <em>Homo sapiens</em>. El análisis comparativo de ambos genomas 
        ha revelado que aproximadamente el <strong>75% de los genes humanos vinculados a enfermedades tienen al menos un ortólogo 
        funcional en la mosca</strong>. Esta asombrosa conservación genómica, aliada a las potentes herramientas genéticas disponibles, 
        ha instaurado a <em>Drosophila</em> como una plataforma preclínica indispensable.
      </p>

      <h3 class="tratado-subseccion-titulo">Enfermedades Modeladas en Drosophila</h3>
      <p class="tratado-p">
        El modelo de la mosca ha demostrado un inmenso valor en la disección de <strong>enfermedades neurodegenerativas</strong>. 
        En el <strong>Alzheimer</strong>, se han modelado las vías de la proteína precursora amiloidea (APP), las presenilinas y la proteína Tau. 
        Al expresar isoformas tóxicas de estas proteínas humanas en el cerebro u ojo de la mosca (aprovechando la arquitectura de la retina del 
        ojo compuesto), se observan fenotipos de "ojo rugoso", que reflejan neurodegeneración y permiten escrutinios génicos (<em>screens</em>) 
        para identificar modificadores de la enfermedad. Similarmente, genes clave del <strong>Parkinson</strong> como <em>Pink1</em>, <em>Parkin</em>, 
        y <em>DJ-1</em> fueron dilucidados primero en drosophila, demostrando su función coordinada en el mantenimiento mitocondrial y la viabilidad dopaminérgica.
      </p>
      <p class="tratado-p">
        Además de la neurodegeneración, <em>Drosophila</em> ha sido instrumental en oncología. Vías cruciales en <strong>cáncer humano</strong> 
        como Notch, Wnt/Wingless y Ras fueron descubiertas explícitamente en el díptero. Las mutaciones letales proporcionadas a menudo por elementos transponibles 
        y desórdenes en cascadas de señalización proporcionan pistas directas sobre la tumorigénesis y el crecimiento descontrolado, al igual que los 
        modelos con moscas ayudan a investigar cardiopatías e, incluso, la mecánica de las anomalías del cierre de la pared ventral.
      </p>

      <h3 class="tratado-subseccion-titulo">El Arsenal Experimental: GAL4/UAS, CRISPR y ARNi</h3>
      <p class="tratado-p">
        La modelización de desórdenes humanos en la mosca no sería posible sin un sistema de control de la expresión de vanguardia: 
        el <strong>sistema UAS-GAL4</strong>, adoptado de la levadura. Éste permite a los investigadores dirigir la expresión de un transgén humano—o de 
        un gen endógeno—de una forma precisa hacia tejidos patológico-específicos, como las neuronas serotoninérgicas del cerebro adulto. 
      </p>
      <p class="tratado-p">
        Por otra parte, la <strong>interferencia de ARN (ARNi) sistémica</strong> acoplada al sistema GAL4 posibilita "silenciar" 
        la transcripción de genes concretos de forma temporal sin que la mutación de pérdida de función resulte letal durante el desarrollo larval. 
        Más recientemente, el uso adaptado de <strong>CRISPR-Cas9</strong> ha permitido reemplazar limpiamente alelos nativos por versiones con 
        mutaciones ortólogas y precisas procedentes de pacientes humanos, produciendo así equivalentes avatar patológicos dentro del cuerpo de una mosca.
      </p>
      <div class="cita-academica">
        <p>«El legado de Thomas Hunt Morgan y su Columbia Fly Room trasciende las leyes cualitativas de la recombinación: el organismo que propulsó la Genética Clásica es hoy el bisturí primigenio de la Medicina Genómica Translacional.»</p>
      </div>
    `
  },
  
  // ══════════════════════════════════════════════════════
  // VII. DINÁMICA EVOLUTIVA — EL MODELO WRIGHT-FISHER
  // ══════════════════════════════════════════════════════
  {
    id: 'seccion-VII',
    numero: 'VII',
    titulo: 'Dinámica Evolutiva y el Modelo Wright-Fisher',
    contenido: `
      <p class="tratado-p">
        Si la selección natural es la «supervivencia del más apto», el modelo de <strong>Wright-Fisher</strong> nos explica qué sucede 
        cuando permitimos que el azar (la deriva genética) tome las riendas de la herencia. Desarrollado de forma independiente por 
        Sewall Wright y Ronald Fisher en la década de 1930, este modelo constituye el «estándar de oro» en la genética de poblaciones 
        para describir la trayectoria de las frecuencias génicas en el tiempo.
      </p>

      <h3 class="tratado-subseccion-titulo">Supuestos Fundamentales: El "Mundo Ideal"</h3>
      <p class="tratado-p">
        Para que el rigor matemático sea aplicable, el modelo asume una población bajo condiciones ideales:
      </p>
      <ul>
        <li><strong>Tamaño poblacional constante ($N$):</strong> No hay fluctuaciones ecológicas en el censo.</li>
        <li><strong>Generaciones no solapadas:</strong> Los padres mueren tras la reproducción simultánea.</li>
        <li><strong>Apareamiento aleatorio (Panmixia):</strong> No hay selección sexual ni estratificación.</li>
        <li><strong>Ausencia de fuerzas externas:</strong> En su forma básica, no hay mutación ni migración.</li>
        <li><strong>Diploidía ($2N$):</strong> Cada individuo aporta dos alelos al pool gamético global.</li>
      </ul>

      <h3 class="tratado-subseccion-titulo">La Base Matemática: Muestreo Binomial</h3>
      <p class="tratado-p">
        El corazón del modelo es el muestreo aleatorio. La probabilidad de que un alelo con frecuencia actual $p$ tenga exactamente 
        $j$ copias en la siguiente generación de tamaño $2N$ se rige por la distribución binomial:
      </p>
      <div class="formula-block">
        <span class="formula-label">Probabilidad de Transición (Binomial)</span>
        <span id="formula-wf-binomial"></span>
      </div>

      <h3 class="tratado-subseccion-titulo">Dinámica de la Deriva y Heterocigosidad</h3>
      <p class="tratado-p">
        La consecuencia inmediata de este muestreo es la <strong>Deriva Genética</strong>. Cuanto más pequeña es la población ($N$), 
        mayor es la varianza del cambio en la frecuencia del alelo ($\text{Var}(\Delta p)$), provocando fluctuaciones violentas que 
        inevitablemente conducen a la <strong>fijación</strong> ($q=1$) o a la <strong>extinción</strong> ($q=0$).
      </p>
      <div class="formula-block">
        <span class="formula-label">Varianza de frecuencia y Decaimiento de la Diversidad</span>
        <span id="formula-wf-varianza"></span>
        <span id="formula-wf-hetero"></span>
      </div>
      <p class="tratado-p">
        Esto implica que la heterocigosidad ($H$) disminuye en cada generación en una proporción de $1/2N$, que representa la probabilidad 
        de auto-coalescencia en un paso. A largo plazo, toda población finita tiende a la homogeneidad genómica absoluta.
      </p>

      <h3 class="tratado-subseccion-titulo">Tiempo de Fijación y el Coalescente</h3>
      <p class="tratado-p">
        Para un mutante nuevo que aparece por azar ($1/2N$), el tiempo medio esperado para su fijación es de aproximandamente:
      </p>
      <div class="formula-block">
         <span class="formula-label">Tiempo medio de fijación ($\bar{t}_{fix}$)</span>
         <span id="formula-wf-tfix"></span>
      </div>
      <p class="tratado-p">
        Finalmente, mientras Wright-Fisher mira hacia el futuro, la <strong>Teoría del Coalescente (Kingman, 1982)</strong> utiliza 
        esta misma lógica estocástica para mirar hacia el pasado, permitiendo calcular el tiempo transcurrido hasta el 
        <strong>Ancestro Común Más Reciente (mrca)</strong> de una muestra genética actual.
      </p>
    `
  },
];

// ─── CATÁLOGO DE MUTACIONES ───────────────────────────────────
const MUTACIONES_CATALOGO = [
  { nombre: 'white', simbolo: 'w (1-1.5)', cat: 'Color de ojos', desc: 'El gen white codifica un transportador ABC de la membrana de los gránulos pigmentarios. Mutaciones de pérdida de función impiden el transporte de precursores de xantomatina y drosopterina, produciendo el fenotipo de ojos blancos. Ligado al cromosoma X.' },
  { nombre: 'sepia', simbolo: 'se (3-26.0)', cat: 'Color de ojos', desc: 'Ausencia de pterobiopterina. Ojos de color marrón oscuro-sepia. Mutación autosómica en el cromosoma III; afecta la vía de síntesis de drosopterinas sin impactar la xantomatina.' },
  { nombre: 'cinnabar', simbolo: 'cn (2-57.5)', cat: 'Color de ojos', desc: 'Bloqueo en la conversión de triptófano a xantoenopterina. Ojos rojo-anaranjado brillante. Autosómico (cromosoma II). Epistático sobre scarlet en ciertos fondos genéticos.' },
  { nombre: 'scarlet', simbolo: 'st (3-44.0)', cat: 'Color de ojos', desc: 'Defecto en la vía de la xantomatina. Ojos escarlata. Cuando se combina con brown, produce ojos blancos, lo que permitió a Bridges demostrar la interacción génica por primera vez.' },
  { nombre: 'vestigial', simbolo: 'vg (2-67.5)', cat: 'Morfología de alas', desc: 'Reducción severa del disco imaginal de ala por pérdida del factor de transcripción Vestigial, que actúa en cooperación con Scalloped. El homocigoto muestra alas vestigiales no funcionales muy reducidas.' },
  { nombre: 'curly', simbolo: 'Cy (2-6.1)', cat: 'Morfología de alas', desc: 'Dominante. Las alas curvadas hacia arriba en el adulto. Homocigoto letal. Ampliamente usado en cromosomas balance para el cromosoma II.' },
  { nombre: 'apterous', simbolo: 'ap (2-55.7)', cat: 'Morfología de alas', desc: 'Pérdida completa de tejido alar. El gen apterous codifica un factor LIM-homeodomain esencial para el compartimento dorsal del disco imaginal de ala.' },
  { nombre: 'ebony', simbolo: 'e (3-70.7)', cat: 'Color de cuerpo', desc: 'Acumulación de β-alanina y defecto en la síntesis de melanina. Cuerpo negro intenso. Implicado en neurotransmisión GABA. Afecta también al comportamiento locomotor.' },
  { nombre: 'yellow', simbolo: 'y (1-0.0)', cat: 'Color de cuerpo', desc: 'Gen ligado al X más distal. Cuerpo y alas de color amarillo por reducción de melanina negra (DOPA-melanina). El producto génico regula la expresión de Yellow-e sintetasa.' },
  { nombre: 'black', simbolo: 'b (2-48.5)', cat: 'Color de cuerpo', desc: 'Exceso de dopamina convertida a melanina en el tejido nervioso y cuticular. Cuerpo más oscuro de lo normal. Autosómico, cromosoma II.' },
  { nombre: 'Antennapedia', simbolo: 'Antp (3-47.5)', cat: 'Homeótico', desc: 'Dominante. Transforma la antena en una pata protorácica. Gen Hox con homeodomain que especifica identidad torácica. Expresión ectópica en el disco de antena causa la homeosis completa.' },
  { nombre: 'singed', simbolo: 'sn (1-21.0)', cat: 'Morfología de cerdas', desc: 'Cerdas retorcidas y acortadas por mutación en la Fascina (proteína de unión a actina F). Ligado al cromosoma X. La actina polimerizada en las cerdas requiere la fascina para su empaquetamiento.' },
];

// ─── RENDERIZADO PRINCIPAL ────────────────────────────────────
function initTratado() {
  const cont = document.getElementById('tratado-contenido');
  const toc  = document.getElementById('toc-lista');
  if (!cont || cont.innerHTML.length > 100) return; // ya renderizado

  // Generar TOC
  toc.innerHTML = TRATADO_SECCIONES.map(s => `
    <li><a href="#${s.id}" onclick="scrollTratado('${s.id}')">${s.numero}. ${s.titulo}</a></li>
  `).join('');

  // Generar secciones
  cont.innerHTML = TRATADO_SECCIONES.map(s => `
    <section class="tratado-seccion" id="${s.id}">
      <span class="num-seccion">§ ${s.numero}</span>
      <h2 class="tratado-seccion-titulo">${s.titulo}</h2>
      ${s.contenido}
    </section>
  `).join('');

  // Inyectar catálogo de mutaciones
  const gridMut = document.getElementById('mutacion-grid-contenido');
  if (gridMut) {
    gridMut.innerHTML = MUTACIONES_CATALOGO.map(m => `
      <div class="mutacion-card">
        <div class="mutacion-nombre">${m.nombre}</div>
        <div class="mutacion-simbolo">${m.simbolo}</div>
        <div class="mutacion-desc">${m.desc}</div>
        <span class="mutacion-cat">${m.cat}</span>
      </div>
    `).join('');
  }

  // Renderizar fórmulas KaTeX
  renderizarFormulas();

  // Observador de scroll para TOC activo
  activarObservadorTOC();
}

// ─── FÓRMULAS KATEX ──────────────────────────────────────────
function renderizarFormulas() {
  const formulas = {
    'formula-sxl': String.raw`X{:}A = 1.0 \Rightarrow Sxl^{ON} \rightarrow tra^{ON} \rightarrow Dsx^F \rightarrow \text{Hembra}`,
    'formula-haldane': String.raw`d = -\frac{1}{2}\ln(1 - 2r) \quad \text{donde } r = \text{frecuencia de recombinación observada}`,
    'formula-distancias': String.raw`d_1 = \frac{SCO_1 + DCO}{N} \times 100 \quad \quad d_2 = \frac{SCO_2 + DCO}{N} \times 100`,
    'formula-interferencia': String.raw`C = \frac{DCO_{obs}}{DCO_{esp}} = \frac{DCO_{obs}}{d_1 \times d_2 \times N} \quad \quad I = 1 - C`,
    'formula-wf-binomial': String.raw`P(X_{t+1} = j \mid X_t = i) = \binom{2N}{j} p^j (1-p)^{2N-j}`,
    'formula-wf-varianza': String.raw`\text{Var}(\Delta p) = \frac{p(1-p)}{2N}`,
    'formula-wf-hetero': String.raw`H_{t+1} = H_t \left( 1 - \frac{1}{2N} \right)`,
    'formula-wf-tfix': String.raw`\bar{t}_{fix} \approx 4N \text{ generaciones}`,
  };

  if (typeof katex === 'undefined') return;
  Object.entries(formulas).forEach(([id, latex]) => {
    const el = document.getElementById(id);
    if (el) {
      try {
        katex.render(latex, el, { displayMode: true, throwOnError: false });
      } catch(e) {
        el.textContent = latex;
      }
    }
  });
}

// ─── BUSCADOR INTERNO ─────────────────────────────────────────
let originalHTML = '';
function buscarEnTratado(query) {
  const cont = document.getElementById('tratado-contenido');
  const counter = document.getElementById('tratado-search-count');

  // Guardar HTML original la primera vez
  if (!originalHTML) originalHTML = cont.innerHTML;
  // Restaurar HTML limpio antes de buscar
  cont.innerHTML = originalHTML;
  renderizarFormulas();
  if (!document.getElementById('mutacion-grid-contenido').innerHTML.trim()) {
    document.getElementById('mutacion-grid-contenido').innerHTML = MUTACIONES_CATALOGO.map(m => `
      <div class="mutacion-card">
        <div class="mutacion-nombre">${m.nombre}</div>
        <div class="mutacion-simbolo">${m.simbolo}</div>
        <div class="mutacion-desc">${m.desc}</div>
        <span class="mutacion-cat">${m.cat}</span>
      </div>`).join('');
  }

  const q = query.trim();
  if (!q || q.length < 2) { counter.textContent = ''; return; }

  const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  let count = 0;

  // Recorrer nodos de texto y resaltar
  const walk = node => {
    if (node.nodeType === 3) {
      const matches = [...node.textContent.matchAll(regex)];
      if (matches.length > 0) {
        count += matches.length;
        const span = document.createElement('span');
        span.innerHTML = node.textContent.replace(regex, '<mark class="highlight">$1</mark>');
        node.parentNode.replaceChild(span, node);
      }
    } else if (node.nodeType === 1 && !['SCRIPT','STYLE','INPUT'].includes(node.tagName)) {
      [...node.childNodes].forEach(walk);
    }
  };
  walk(cont);

  counter.textContent = count > 0 ? `${count} resultado${count !== 1 ? 's' : ''}` : 'Sin resultados';

  // Scroll al primer resultado
  const first = cont.querySelector('mark.highlight');
  if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ─── TOC OBSERVADOR DE SCROLL ─────────────────────────────────
function activarObservadorTOC() {
  const secciones = document.querySelectorAll('.tratado-seccion');
  const links = document.querySelectorAll('.tratado-toc ul li a');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(l => l.classList.remove('activo'));
        const link = document.querySelector(`.tratado-toc ul li a[href="#${entry.target.id}"]`);
        if (link) link.classList.add('activo');
      }
    });
  }, { threshold: 0.2, rootMargin: '-100px 0px -60% 0px' });
  secciones.forEach(s => observer.observe(s));
}

function scrollTratado(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ─── HOOK SHOWMODULE PARA TRATADO ─────────────────────────────
(function() {
  const origShow = window.showModule;
  window.showModule = function(nombre) {
    document.querySelectorAll('.module').forEach(m => m.classList.add('hidden'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    const modEl = document.getElementById(`module-${nombre}`);
    const btnEl = document.getElementById(`btn-${nombre}`);
    if (modEl) modEl.classList.remove('hidden');
    if (btnEl) btnEl.classList.add('active');
    if (nombre === 'dashboard') actualizarDashboard();
    if (nombre === 'estadistica') actualizarTablaDesdeEstado();
    if (nombre === 'mapeo3') { if(typeof initMapeo3Tabla==='function') initMapeo3Tabla(); }
    if (nombre === 'tratado') {
      originalHTML = '';
      setTimeout(initTratado, 50);
    }
  };
})();
