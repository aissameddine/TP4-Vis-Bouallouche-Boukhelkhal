d3.json("data/got_social_graph.json").then(function(data) {

    const nodes = data.nodes;
    const links = data.links;

    // Association des infos de chaque personnage par ID pour acces rapide
    const nodesById = {};
    nodes.forEach(n => { nodesById[n.id] = n; });

    const zoneNames = {
        0: "Le Mur & Garde de la Nuit",
        1: "Le Conflans & Nord",
        2: "Winterfell",
        3: "Port-Real & Terres de l'Ouest",
        4: "Peyredragon",
        5: "Confrerie & Terres de la Couronne",
        6: "Essos / Daenerys"
    };

    const zoneColors = [
        "#2563eb", 
        "#0d9488",
        "#6366f1", 
        "#dc2626", 
        "#ea580c", 
        "#8b5cf6", 
        "#d97706" 
    ];

    const zoneScale = d3.scaleOrdinal()
        .domain([0, 1, 2, 3, 4, 5, 6])
        .range(zoneColors);

    // Remplissage de la legende des zones dans le DOM
    const legendDiv = d3.select("#zones-legend");
    Object.keys(zoneNames).forEach(z => {
        const item = legendDiv.append("div").attr("class", "legend-chip");
        item.append("div")
            .attr("class", "color-box")
            .style("background-color", zoneScale(z));
        item.append("span").text(zoneNames[z]);
    });

    // Calcul de la matrice d'adjacence symetrique (etape 6)
    // createAdjacencyMatrix est fourni par matrixManagement.js
    const matrix = createAdjacencyMatrix(nodes, links, appearances, true);

    const maxWeight = d3.max(matrix, d => d.weight);

    // Mise à jour du bandeau de statistiques
    d3.select("#stat-nodes").text(nodes.length);
    d3.select("#stat-links").text(links.length);
    const density = ((links.length / (nodes.length * (nodes.length - 1) / 2)) * 100).toFixed(1);
    d3.select("#stat-density").text(density + "%");
    d3.select("#stat-max-weight").text("96");
    d3.select("#stat-top-inf").text("Tyrion (36)");

    // Dimensions et Marges
    const margin = { top: 140, right: 20, bottom: 20, left: 140 };
    const width = 1000;
    const height = 1000;
    const size = Math.min(width - margin.left - margin.right, height - margin.top - margin.bottom);

    const svg = d3.select("#matrix-container")
        .append("svg")
        .attr("width", size + margin.left + margin.right)
        .attr("height", size + margin.top + margin.bottom);

    // Guide lines pour le reticule interactif
    const guidesGroup = svg.append("g").attr("class", "guides").attr("transform", `translate(${margin.left}, ${margin.top})`);
    const xGuide = guidesGroup.append("line").attr("class", "guide-line").style("display", "none");
    const yGuide = guidesGroup.append("line").attr("class", "guide-line").style("display", "none");

    const chart = svg.append("g")
        .attr("transform", `translate(${margin.left}, ${margin.top})`);

    // echelles scaleBand initiales
    let currentOrderName = "zones";
    let currentOrder = zones;

    const xScale = d3.scaleBand()
        .domain(currentOrder)
        .range([0, size])
        .paddingInner(0.08);

    const yScale = d3.scaleBand()
        .domain(currentOrder)
        .range([0, size])
        .paddingInner(0.08);

    // echelle d'opacite modulee par le poids (etape 6)
    const opacityScale = d3.scaleLinear()
        .domain([1, maxWeight])
        .range([0.25, 1.0]);

    // Fonction de coloration selon la co-presence dans une meme zone (etape 6)
    function getCellColor(d) {
        if (d.weight === 0) return "transparent";
        if (d.zone_s === d.zone_t) {
            return zoneScale(d.zone_s); // Meme zone : couleur de la zone
        } else {
            return "#64748b"; // Zones differentes : gris d'interaction neutre
        }
    }

    // Groupe pour les etiquettes des colonnes (X)
    const xLabelsGroup = chart.append("g").attr("class", "x-axis-labels");

    // Groupe pour les etiquettes des lignes (Y)
    const yLabelsGroup = chart.append("g").attr("class", "y-axis-labels");

    // Groupe pour les cellules de la matrice
    const cellsGroup = chart.append("g").attr("class", "matrix-cells");

    const tooltip = d3.select("#tooltip");

    // Fonction de dessin / mise à jour
    function update(newPositions) {
        xScale.domain(newPositions);
        yScale.domain(newPositions);

        // 1. Dessin / Transition des cellules de la matrice
        const cells = cellsGroup.selectAll("rect")
            .data(matrix, d => d.id);

        cells.enter()
            .append("rect")
            .attr("x", d => xScale(d.x))
            .attr("y", d => yScale(d.y))
            .attr("width", xScale.bandwidth())
            .attr("height", yScale.bandwidth())
            .attr("fill", d => getCellColor(d))
            .attr("fill-opacity", d => d.weight > 0 ? opacityScale(d.weight) : 0)
            .attr("stroke", d => d.weight > 0 ? "rgba(255,255,255,0.3)" : "#f1f5f9")
            .attr("stroke-width", "0.3px")
            .on("mouseover", function(event, d) {
                if (d.weight === 0) return;

                // Mettre en evidence les etiquettes d'axes
                d3.selectAll(`.label-x-${d.x}`).classed("active", true);
                d3.selectAll(`.label-y-${d.y}`).classed("active", true);

                // Afficher le reticule interactif
                const cellX = xScale(d.x) + xScale.bandwidth() / 2;
                const cellY = yScale(d.y) + yScale.bandwidth() / 2;

                xGuide.attr("x1", cellX).attr("x2", cellX).attr("y1", 0).attr("y2", size).style("display", "block");
                yGuide.attr("x1", 0).attr("x2", size).attr("y1", cellY).attr("y2", cellY).style("display", "block");

                // Contenu du tooltip
                const sameZone = d.zone_s === d.zone_t;
                const zoneText = sameZone 
                    ? `<span class="badge" style="background:${zoneScale(d.zone_s)}">${zoneNames[d.zone_s]}</span>`
                    : `<div style="margin-top:4px; font-size:11px;">
                         <span class="badge" style="background:${zoneScale(d.zone_s)}">${nodesById[d.x].character} : ${zoneNames[d.zone_s]}</span><br/>
                         <span class="badge" style="background:${zoneScale(d.zone_t)}">${nodesById[d.y].character} : ${zoneNames[d.zone_t]}</span>
                       </div>`;

                tooltip.style("display", "block")
                    .html(`
                        <strong>${d.name_s} ↔ ${d.name_t}</strong><br/>
                        Poids : <strong>${d.weight}</strong> interaction${d.weight > 1 ? 's' : ''}<br/>
                        ${zoneText}
                        ${sameZone ? '<div style="color:#22c55e; font-size:10px; font-weight:600; margin-top:4px;">✔ Co-presence intra-zone</div>' : ''}
                    `);
            })
            .on("mousemove", function(event) {
                const containerRect = document.getElementById("matrix-container").getBoundingClientRect();
                tooltip.style("left", (event.clientX - containerRect.left + 15) + "px")
                       .style("top", (event.clientY - containerRect.top + 15) + "px");
            })
            .on("mouseout", function(event, d) {
                d3.selectAll(`.label-x-${d.x}`).classed("active", false);
                d3.selectAll(`.label-y-${d.y}`).classed("active", false);
                xGuide.style("display", "none");
                yGuide.style("display", "none");
                tooltip.style("display", "none");
            })
            .merge(cells)
            .transition()
            .duration(800)
            .attr("x", d => xScale(d.x))
            .attr("y", d => yScale(d.y))
            .attr("width", xScale.bandwidth())
            .attr("height", yScale.bandwidth());

        cells.exit().remove();

        // 2. elements textuels : etiquettes X (haut, rotation -90°)
        const xLabels = xLabelsGroup.selectAll("text")
            .data(nodes, d => d.id);

        xLabels.enter()
            .append("text")
            .attr("class", d => `axis-label label-x-${d.id}`)
            .attr("text-anchor", "start")
            .text(d => d.character)
            .attr("transform", d => `translate(${xScale(d.id) + xScale.bandwidth()/2}, -6) rotate(-90)`)
            .style("opacity", 0)
            .transition()
            .duration(800)
            .style("opacity", 1);

        xLabels.transition()
            .duration(800)
            .attr("transform", d => `translate(${xScale(d.id) + xScale.bandwidth()/2}, -6) rotate(-90)`);

        xLabels.exit().remove();

        // 3. elements textuels : etiquettes Y (gauche)
        const yLabels = yLabelsGroup.selectAll("text")
            .data(nodes, d => d.id);

        yLabels.enter()
            .append("text")
            .attr("class", d => `axis-label label-y-${d.id}`)
            .attr("text-anchor", "end")
            .attr("dx", "-6")
            .attr("dy", "3")
            .text(d => d.character)
            .attr("transform", d => `translate(0, ${yScale(d.id) + yScale.bandwidth()/2})`)
            .style("opacity", 0)
            .transition()
            .duration(800)
            .style("opacity", 1);

        yLabels.transition()
            .duration(800)
            .attr("transform", d => `translate(0, ${yScale(d.id) + yScale.bandwidth()/2})`);

        yLabels.exit().remove();
    }

    // Premier dessin initialise par zone
    update(zones);

    // Ecouteur sur le selecteur <select> pour le reordonnancement
    d3.select("#order-select").on("change", function(event) {
        currentOrderName = event.target.value;

        let newPositions;
        if (currentOrderName === "appearances") {
            newPositions = appearances;
        } else if (currentOrderName === "zones") {
            newPositions = zones;
        } else if (currentOrderName === "influences") {
            newPositions = influences;
        }

        update(newPositions);
    });

});