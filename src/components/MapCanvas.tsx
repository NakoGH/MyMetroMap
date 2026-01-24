import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import rawData from '../data/lyon_metro.json';
import type { UserProfile, NetworkData, Station, Link } from '../types';
import { findShortestPath } from '../pathfinding';

// On force le typage du JSON importé
const data: NetworkData = rawData as unknown as NetworkData;

interface MapCanvasProps {
  userProfile: UserProfile;
}

const MapCanvas: React.FC<MapCanvasProps> = ({ userProfile }) => {
  // On précise que la ref pointe vers un SVG Element
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    // Nettoyage
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 800;
    const height = 600;

    // Groupe principal pour le zoom et le pan
    const g = svg.append("g");

    // Configuration du zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 8]) // Limite du zoom (de 50% à 800%)
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    // Application du zoom au SVG
    svg.call(zoom);

    // --- 1. FONCTIONS DE PROJECTION ---
    const isSchematic = userProfile.mapType === 'schematisee';

    const projection = d3.geoMercator()
      .center([4.8325, 45.7565])
      .scale(2000000)
      .translate([width / 2, height / 2]);

    // Fonctions typées pour récupérer X et Y
    const getX = (s: Station): number => {
      if (isSchematic) return s.coords.schematic.x;
      const coords = projection([s.coords.geo.lon, s.coords.geo.lat]);
      return coords ? coords[0] : 0;
    };

    const getY = (s: Station): number => {
      if (isSchematic) return s.coords.schematic.y;
      const coords = projection([s.coords.geo.lon, s.coords.geo.lat]);
      return coords ? coords[1] : 0;
    };

    // --- 2. CONFIGURATION DES COURBES ---
    let curveType: d3.CurveFactory = d3.curveLinear; // Type spécifique D3
    if (userProfile.geometry === 'concentrique') {
        curveType = d3.curveCatmullRom.alpha(0.5);
    } else if (userProfile.geometry === 'topographique') {
        curveType = d3.curveStepBefore;
    }

    // Le générateur de ligne typé pour accepter un tableau de Station
    const lineGenerator = d3.line<Station>()
      .x(d => getX(d))
      .y(d => getY(d))
      .curve(curveType);

    const pathStations = findShortestPath(
        userProfile.domicile, 
        userProfile.travail, 
        data.links
    );
    const isLinkActive = (link: Link): boolean => {
        // Si pas de trajet calculé, on affiche tout ou rien selon ton choix
        if (pathStations.length < 2) return true; 

        const sourceIndex = pathStations.indexOf(link.source);
        const targetIndex = pathStations.indexOf(link.target);

        // Vérifie s'ils sont tous les deux dans le chemin
        if (sourceIndex !== -1 && targetIndex !== -1) {
            // Vérifie s'ils sont voisins directs dans le tableau du chemin
            // (ex: index 0 et 1, ou 1 et 2)
            return Math.abs(sourceIndex - targetIndex) === 1;
        }
        return false;
    };
    // --- DESSIN DES LIENS (Mise à jour) ---
    g.selectAll("path.link")
        .data(data.links)
        .enter()
        .append("path")
        .attr("class", "link")
        .attr("d", (d: Link) => {
            /* ... ton code existant pour d ... */
            const sourceNode = data.stations.find(s => s.id === d.source);
            const targetNode = data.stations.find(s => s.id === d.target);
            if (sourceNode && targetNode) return lineGenerator([sourceNode, targetNode]);
            return null;
        })
        .attr("fill", "none")
        // COULEUR : Si actif, couleur du profil. Sinon gris clair.
        .attr("stroke", (d: Link) => {
            const active = isLinkActive(d);
            if (active) return userProfile.lineColor; 
            return "#e0e0e0"; // Gris clair pour les lignes inactives
        })
        // EPAISSEUR : Si actif, gros trait. Sinon trait fin.
        .attr("stroke-width", (d: Link) => {
            const active = isLinkActive(d);
            if (active) return userProfile.modeAffichage === 'mobile' ? 8 : 6;
            return 2; // Trait fin pour le contexte
        })
        // OPACITÉ : On peut aussi jouer là-dessus
        .attr("opacity", (d: Link) => {
            return isLinkActive(d) ? 1 : 0.3;
    });
    // --- 4. DESSIN DES STATIONS ---
    g.selectAll("circle.station")
      .data(data.stations)
      .enter()
      .append("circle")
      .attr("class", "station")
      .attr("cx", (d: Station) => getX(d))
      .attr("cy", (d: Station) => getY(d))
      .attr("r", (d: Station) => d.importance === 1 ? 8 : 5)
      .attr("fill", "white")
      .attr("stroke", "black")
      .attr("stroke-width", 2);
    
    // --- 5. DESSIN DES LABELS (NOMS DES STATIONS) ---
    g.selectAll("text.label")
      .data(data.stations)
      .enter()
      .append("text")
      .attr("class", "label")
      .text((d: Station) => {
          // Mode Mobile : on n'affiche que les stations importantes ou le trajet
          if (userProfile.modeAffichage === 'mobile') {
             const isImportant = d.importance === 1;
             const isInPath = pathStations.includes(d.id);
             return (isImportant || isInPath) ? d.name : "";
          }
          return d.name; 
      })
      .attr("x", (d: Station) => getX(d))
      .attr("y", (d: Station) => getY(d))
      .attr("font-family", "Arial, sans-serif")
      .attr("font-size", userProfile.modeAffichage === 'mobile' ? "12px" : "10px")
      .attr("font-weight", (d: Station) => d.importance === 1 ? "bold" : "normal")
      // Gestion intelligente de la position (Anchor)
      .attr("text-anchor", (d: Station) => {
          if (d.label_anchor?.includes("left")) return "end";
          if (d.label_anchor?.includes("right")) return "start";
          return "middle";
      })
      .attr("dy", (d: Station) => { // Décalage vertical
          if (d.label_anchor?.includes("top")) return -15;
          if (d.label_anchor?.includes("bottom")) return 25;
          return 5; // Centré verticalement par défaut
      })
      .attr("dx", (d: Station) => { // Décalage horizontal
          if (d.label_anchor?.includes("left")) return -12;
          if (d.label_anchor?.includes("right")) return 12;
          return 0;
      })
      // Petit contour blanc pour que le texte soit lisible par dessus les lignes (Halo)
      .style("paint-order", "stroke")
      .style("stroke", "white")
      .style("stroke-width", "3px")
      .style("stroke-linecap", "round")
      .style("stroke-linejoin", "round");


    // --- 6. LOGIQUE ICÔNE DOMICILE ---
    if (userProfile.domicile) {
        const homeStation = data.stations.find(s => s.id === userProfile.domicile);
        if (homeStation) {
             g.append("text")
                .attr("x", getX(homeStation))
                .attr("y", getY(homeStation) + 30)
                .text("🏠")
                .attr("font-size", "24px")
                .attr("text-anchor", "middle")
                .style("pointer-events", "none"); // Pour ne pas bloquer les clics
        }
    }

  }, [userProfile]); 

  return <svg ref={svgRef} width={800} height={600} style={{border: '1px solid #ddd', borderRadius: '8px'}} />;
};

export default MapCanvas;