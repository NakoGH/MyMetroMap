import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import rawData from '../data/lyon_metro.json';
import type { UserProfile, NetworkData, Station, Link } from '../types';
import { findShortestPath } from '../pathfinding';
import { forceOctilinear } from '../utils';

// On force le typage du JSON importé
const data: NetworkData = rawData as unknown as NetworkData;

interface MapCanvasProps {
  userProfile: UserProfile;
}

const MapCanvas: React.FC<MapCanvasProps> = ({ userProfile }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Ref pour stocker la simulation et pouvoir l'arrêter si on change de page
  const simulationRef = useRef<d3.Simulation<Station, undefined> | null>(null);

    // Fonctions de gestion du Drag (Typées pour D3 + TS)
  const dragStarted = (event: any, d: any) => {
    if (!event.active && simulationRef.current) simulationRef.current.alphaTarget(0.3).restart();
    d.fx = d.x; // fx = Fixed X (on fixe la position)
    d.fy = d.y;
  };

  const dragged = (event: any, d: any) => {
    d.fx = event.x;
    d.fy = event.y;
  };

  const dragEnded = (event: any, d: any) => {
    if (!event.active && simulationRef.current) simulationRef.current.alphaTarget(0);
    // Si tu veux que la station reste fixe après le lâcher, garde fx/fy.
    // Si tu veux qu'elle flotte à nouveau, mets d.fx = null; d.fy = null;
    d.fx = event.x; 
    d.fy = event.y;
  };

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // Reset

    const width = 800;
    const height = 600;

    // Groupe principal pour le zoom et le pan
    const g = svg.append("g");

    // Configuration du zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 8]) // Limite du zoom (de 10% à 800%)
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    // Application du zoom au SVG
    svg.call(zoom);

    // --- PRÉPARATION DES DONNÉES ---
    // D3 modifie les objets directement. Pour éviter les bugs avec React,
    // on crée une copie profonde des données à chaque rendu.
    const stations: Station[] = JSON.parse(JSON.stringify(data.stations));
    const links: Link[] = JSON.parse(JSON.stringify(data.links));

    // --- LOGIQUE DE PROJECTION GÉOGRAPHIQUE (BASE) ---
    const projection = d3.geoMercator()
      .center([4.843, 45.758]) // Centré globalement sur Lyon
      .scale(2000000)
      .translate([width / 2, height / 2]);

    // On initialise les positions X/Y de départ basées sur la géographie
    // Cela aide l'algorithme à garder le Nord en haut.
    stations.forEach(d => {
        const coords = projection([d.coords.geo.lon, d.coords.geo.lat]);
        if (coords) {
            d.x = coords[0];
            d.y = coords[1];
        }
    });

    // --- LE MOTEUR DE RENDU (FONCTION UPDATE) ---
    // Cette fonction sera appelée à chaque "tick" de la simulation ou une seule fois en mode statique
    const draw = () => {
        g.selectAll("*").remove(); // On efface tout (approche naïve mais simple)

        // Générateur de courbes
        let curveType: d3.CurveFactory = d3.curveLinear; // Par défaut (Octilinéaire/Direct)

        switch (userProfile.geometry) {
            case 'concentrique':
                // Lignes fluides, style "biologique" ou "rivière"
                curveType = d3.curveCatmullRom.alpha(0.5); 
                break;
            case 'rectiligne':
                // Lignes en escalier (angles à 90° uniquement), style "8-bit" ou "circuit imprimé"
                curveType = d3.curveStepBefore; 
                break;
            case 'topographique':
                // Lignes droites directes (le classique)
                curveType = d3.curveLinear; 
                break;
            default:
                curveType = d3.curveLinear;
        }

        const lineGenerator = d3.line<Station>()
            .x(d => d.x!)
            .y(d => d.y!)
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
        // 1. Dessiner les Liens
        g.selectAll("path.link")
            .data(links)
            .enter()
            .append("path")
            .attr("d", d => {
                // D3 Force remplace les IDs par les objets complets dans d.source/d.target
                // Mais en mode statique, c'est des strings. Il faut gérer les deux cas ou bien typer strictement.
                // Pour simplifier ici, on recherche les noeuds :
                const s = stations.find(st => st.id === (typeof d.source === 'object' ? (d.source as any).id : d.source));
                const t = stations.find(st => st.id === (typeof d.target === 'object' ? (d.target as any).id : d.target));
                if (s && t) return lineGenerator([s, t]);
                return null;
            })
            .attr("stroke", userProfile.lineColor)
            .attr("stroke-width", 5)
            .attr("fill", "none")
            .attr("stroke-linecap", userProfile.geometry === 'rectiligne' ? "square" : "round")
            .attr("stroke-linejoin", userProfile.geometry === 'rectiligne' ? "miter" : "round")
            // Effet esthétique : Si rectiligne, on fait des traits un peu plus fins et techniques
            .attr("stroke-width", d => {
                const baseWidth = isLinkActive(d) ? 8 : 4;
                return userProfile.geometry === 'rectiligne' ? baseWidth - 2 : baseWidth;
            })

        // 2. Dessiner les Stations (avec Drag & Drop)
        const node = g.selectAll("circle") // On nomme la sélection "node"
            .data(stations)
            .enter()
            .append("circle")
            .attr("cx", d => d.x!)
            .attr("cy", d => d.y!)
            .attr("r", d => d.importance === 1 ? 8 : 5)
            .attr("fill", "white")
            .attr("stroke", "black")
            .attr("stroke-width", 2)
            .attr("cursor", "grab"); // Change le curseur pour indiquer qu'on peut attraper

        // On applique le comportement de drag
        // Note: en D3 v6/v7 avec React, l'appel est un peu verbeux
        node.call(d3.drag<SVGCircleElement, Station>()
            .on("start", dragStarted)
            .on("drag", dragged)
            .on("end", dragEnded) as any
        );
            
        // 3. Dessiner les Labels
        g.selectAll("text.label")
            .data(stations)
            .enter()
            .append("text")
            .attr("class", "label")
            .attr("x", d => d.x!)
            .attr("y", d => d.y! - 10)
            .text(d => d.name)
            .attr("font-size", "10px")
            .attr("text-anchor", "middle");

        // 4. Dessiner les Icônes (Domicile / Travail / Intérêt)
        g.selectAll("text.icon")
            .data(stations)
            .enter()
            .append("text")
            .attr("class", "icon")
            .attr("x", d => d.x!)
            .attr("y", d => d.y! - 20) // Un peu au-dessus du label
            .text(d => {
                if (d.id === userProfile.domicile) return "🏠";
                if (d.id === userProfile.travail) {
                     // Logique métier simple
                     if (userProfile.profession === 'etudiant') return "🎓";
                     if (userProfile.profession === 'travailleur') return "💼";
                     return "📍";
                }
                return ""; // Rien pour les autres
            })
            .attr("font-size", "20px")
            .attr("text-anchor", "middle")
            .style("pointer-events", "none"); // Pour ne pas gêner le drag & drop
    };

    // --- BRANCHEMENT : MODE STATIQUE VS SIMULATION ---

    if (userProfile.mapType === 'geographique') {
        // En mode géo, on ne lance pas la simulation, on utilise juste les coords projetées
        draw(); 
    } 
    else {// ... Dans le useEffect, partie simulation ...
        if (userProfile.mapType === 'schematisee') {
            // Si l'utilisateur choisit le mode "Octilinéaire" strict
            const isOctilinearMode = userProfile.geometry === 'topographique'; 

            const simulation = d3.forceSimulation<Station>(stations)
                .force("charge", d3.forceManyBody().strength(-300)) // Répulsion forte pour aérer
                .force("center", d3.forceCenter(width / 2, height / 2))
                .force("collide", d3.forceCollide().radius(15)); // Éviter que les stations se touchent

            // Force de lien standard (pour garder les distances)
            simulation.force("link", d3.forceLink(links)
                .id((d: any) => d.id)
                .distance(isOctilinearMode ? 60 : 40) // Plus long en octilinéaire pour laisser de la place aux angles
                .strength(1) // Lien rigide
            );

            // --- LA TOUCHE MAGIQUE OCTILINÉAIRE ---
            if (isOctilinearMode) {
                // 1. On force les angles (Notre fonction custom)
                // On le met dans l'event "tick" ou via une force custom plugin
                // La façon la plus simple en D3 v7 est d'ajouter un callback 'tick' qui applique la force manuellement
                // Mais pour l'intégrer proprement comme une force:
                simulation.force("octilinear", forceOctilinear(links, 0.8));

                // 2. On force la Grille (Indispensable pour que 45° fonctionne mathématiquement)
                // Si dx = dy, alors l'angle est de 45°. Donc il faut une grille carrée.
                const gridSize = 40;
                simulation.force("grid", alpha => {
                    stations.forEach(d => {
                        if(!d.x || !d.y) return;
                        // Snap doux vers la grille
                        d.x += (Math.round(d.x / gridSize) * gridSize - d.x) * alpha * 0.5;
                        d.y += (Math.round(d.y / gridSize) * gridSize - d.y) * alpha * 0.5;
                    });
                });
            }

            simulation.on("tick", draw);
            simulationRef.current = simulation;
        }
    }

    // Cleanup : arrêter la simulation quand le composant est démonté
    return () => {
        if (simulationRef.current) simulationRef.current.stop();
    };

  }, [userProfile]); // Se relance si le profil change

  return <svg ref={svgRef} width={800} height={600} style={{border: '1px solid #ccc'}} />;
};

export default MapCanvas;