import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { UserProfile } from '../types';
// import metroData from '../data/lyon_metro.json';

// Mapping des IDs vers les noms de stations
const stationIdToName: Record<string, string> = {
  "ampere": "Ampère - V.Hugo",
  "bellecour": "Bellecour",
  "brotteaux": "Brotteaux",
  "charpennes": "Charpennes",
  "cordeliers": "Cordeliers",
  "croix_paquet": "Croix-Paquet",
  "croix_rousse": "Croix-Rousse",
  "cuire": "Cuire",
  "cusset": "Cusset",
  "debourg": "Debourg",
  "flachet": "Flachet",
  "foch": "Foch",
  "garibaldi": "Garibaldi",
  "gare_oullins": "Gare d'Oullins",
  "gare_vaise": "Gare de Vaise",
  "gare_venissieux": "Gare de Vénissieux",
  "gorge_loup": "Gorge de Loup",
  "grange_blanche": "Grange Blanche",
  "gratte_ciel": "Gratte-Ciel",
  "guichard": "Place Guichard",
  "guillotiere": "Guillotière",
  "henon": "Hénon",
  "hotel_de_ville": "Hôtel de Ville",
  "jean_jaures": "Place Jean Jaurès",
  "jean_mace": "Jean Macé",
  "la_soie": "Vaulx-en-Velin La Soie",
  "laennec": "Laennec",
  "massena": "Masséna",
  "mermoz": "Mermoz-Pinel",
  "monplaisir": "Monplaisir - Lumière",
  "parilly": "Parilly",
  "part_dieu": "Part-Dieu",
  "perrache": "Perrache",
  "republique": "République",
  "sans_souci": "Sans Souci",
  "saxe_gambetta": "Saxe-Gambetta",
  "stade_gerland": "Stade de Gerland",
  "valmy": "Valmy",
  "vieux_lyon": "Vieux Lyon"
};

// Classification manuelle des stations par niveau de zoom
const stationLevels: Record<string, number> = {
  // Niveau 1: Hubs majeurs - toujours visibles
  "Bellecour": 1,
  "Part-Dieu": 1,
  "Charpennes": 1,
  "Saxe-Gambetta": 1,
  "Hôtel de Ville": 1,
  "Perrache": 1,
  "Guillotière": 1,
  "Vieux Lyon": 1,
  
  // Niveau 2: Stations importantes - visibles à partir de X zoom
  "Cordeliers": 2,
  "Foch": 2,
  "Jean Macé": 2,
  "Place Guichard": 2,
  "Garibaldi": 2,
  "Sans Souci": 2,
  "Monplaisir - Lumière": 2,
  "Grange Blanche": 2,
  "Laennec": 2,
  "Mermoz-Pinel": 2,
  "Parilly": 2,
  "Gare de Vénissieux": 2,
  "Debourg": 2,
  "Stade de Gerland": 2,
  "Gare d'Oullins": 2,
  "Place Jean Jaurès": 2,
  "Brotteaux": 2,
  "Masséna": 2,
  "République": 2,
  "Gratte-Ciel": 2,
  "Flachet": 2,
  "Cusset": 2,
  "Vaulx-en-Velin La Soie": 2,
  
  // Niveau 3: Stations secondaires - visibles à partir de Y zoom
  "Ampère - V.Hugo": 3,
  "Croix-Paquet": 3,
  "Croix-Rousse": 3,
  "Hénon": 3,
  "Cuire": 3,
  "Gare de Vaise": 3,
  "Gorge de Loup": 3,
  "Valmy": 3,
};

const getStationLevel = (stationName: string): number => {
  return stationLevels[stationName] || 3; // Par défaut niveau 3
};

// Interface mise à jour : on attend "geoJsongeoJsonData" en plus du profil
interface StaticMapProps {
  userProfile: UserProfile;
  geoJsonData: any; // Les données GeoJSON passées par le parent
}

const StaticMap: React.FC<StaticMapProps> = ({ userProfile, geoJsonData }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    
    const width = 800;
    const height = 600;
    
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Groupe principal pour tout le contenu (zoomable)
    const g = svg.append("g");

    // Configuration du zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 8]) // Zoom min 0.5x, max 8x
      .on("zoom", (event) => {
        const k = event.transform.k; // Niveau de zoom actuel
        g.attr("transform", event.transform);
        
        // Zoom sémantique: affichage conditionnel des labels par niveau
        g.selectAll(".station-label-level-1")
          .transition()
          .duration(200)
          .style("opacity", 1); // Toujours visibles
        
        g.selectAll(".station-label-level-2")
          .transition()
          .duration(200)
          .style("opacity", k > 0.8 ? 1 : 0); // Visibles à partir de 0.8x
        
        g.selectAll(".station-label-level-3")
          .transition()
          .duration(200)
          .style("opacity", k > 2 ? 1 : 0); // Visibles à partir de 2x
        
        // Taille adaptative: réduire la taille des labels proportionnellement au zoom
        g.selectAll(".station-label")
          .attr("font-size", `${10 / Math.sqrt(k)}px`);
      });

    // Applique le zoom au SVG
    svg.call(zoom as any);

    // 1. CONFIGURATION DE LA PROJECTION
    // C'est l'étape clé : on transforme Lat/Lon en X/Y pixels.
    // .fitSize() va automatiquement centrer et zoomer le GeoJSON pour qu'il remplisse le SVG !
    const projection = d3.geoMercator()
      .fitSize([width, height], geoJsonData);

    const pathGenerator = d3.geoPath().projection(projection);

    // 2. SÉPARATION DES DONNÉES
    // Dans ton GeoJSON, tout est mélangé (Points et LineStrings). On les sépare.
    const lines = geoJsonData.features.filter((f: any) => f.geometry.type === "LineString");
    const stations = geoJsonData.features.filter((f: any) => f.geometry.type === "Point");

    // 3. DESSIN DES LIGNES (LAYER 1)
    g.append("g")
      .attr("class", "lines-layer")
      .selectAll("path")
      .data(lines)
      .enter()
      .append("path")
      .attr("d", (d: any) => pathGenerator(d)) // D3 GeoPath fait tout le travail de dessin !
      .attr("fill", "none")
      // Ton JSON contient la couleur dans properties.lines[0].color
      // Attention : la couleur est souvent sans '#', ex: "0077c0". On ajoute le #.
      .attr("stroke", (d: any) => {
          const colorCode = d.properties.lines?.[0]?.color;
          return colorCode ? `#${colorCode}` : "#999";
      })
      .attr("stroke-width", 6)
      .attr("stroke-linecap", "round")
      .attr("stroke-linejoin", "round");

    // 4. DESSIN DES STATIONS (LAYER 2)
    const stationsGroup = g.append("g").attr("class", "stations-layer");
    
    const stationNodes = stationsGroup.selectAll("g")
      .data(stations)
      .enter()
      .append("g")
      .attr("transform", (d: any) => {
          // On projette le point unique de la station
          const [lon, lat] = d.geometry.coordinates;
          const [x, y] = projection([lon, lat]) || [0, 0];
          return `translate(${x}, ${y})`;
      });

    // Le cercle de la station
    stationNodes.append("circle")
      .attr("r", 4)
      .attr("fill", "white")
      .attr("stroke", "#333")
      .attr("stroke-width", 2);

    // Le Label
    stationNodes.append("text")
      .attr("class", (d: any) => {
        const level = getStationLevel(d.properties.station_label);
        return `station-label station-label-level-${level}`;
      })
      .text((d: any) => d.properties.station_label)
      .attr("dy", -10)
      .attr("text-anchor", "middle")
      .attr("font-size", "10px")
      .attr("font-family", "Arial")
      .attr("font-weight", "bold")
      // Halo blanc pour lisibilité
      .style("paint-order", "stroke")
      .style("stroke", "white")
      .style("stroke-width", "3px")
      // Opacité initiale selon le niveau
      .style("opacity", (d: any) => {
        const level = getStationLevel(d.properties.station_label);
        return level === 1 ? 1 : 0; // Seul niveau 1 visible au démarrage
      });

    // 5. GESTION DU PROFIL (ICÔNES)
    const domicileName = stationIdToName[userProfile.domicile];
    const travailName = stationIdToName[userProfile.travail];

    // Icône Domicile 🏠
    if (domicileName) {
      stationNodes.filter((d: any) => d.properties.station_label === domicileName)
        .append("text")
        .text("🏠")
        .attr("dy", -25)
        .attr("text-anchor", "middle")
        .attr("font-size", "18px");
    }

    // Icône Travail 💼
    if (travailName) {
      stationNodes.filter((d: any) => d.properties.station_label === travailName)
        .append("text")
        .text("💼")
        .attr("dy", domicileName === travailName ? -40 : -25) // Décaler si même station
        .attr("text-anchor", "middle")
        .attr("font-size", "18px");
    }

}, [userProfile, geoJsonData]); // On recharge si les données changent

  return (
    <div style={{ width: '100%', height: '100%', background: '#f9f9f9' }}>
        <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet"/>
    </div>
  );
};

export default StaticMap;