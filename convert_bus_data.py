import json
import re

# Charger les données GeoJSON
with open('c:/Users/rbela/Documents/lyonbus.geojson', 'r', encoding='utf-8') as f:
    bus_data = json.load(f)

# Fonction pour nettoyer les noms de stations
def clean_station_name(name):
    # Remplacer les caractères spéciaux
    name = name.lower()
    replacements = {
        'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
        'à': 'a', 'â': 'a', 'ä': 'a',
        'ô': 'o', 'ö': 'o',
        'û': 'u', 'ü': 'u', 'ù': 'u',
        'ï': 'i', 'î': 'i',
        'ç': 'c',
        "'": '_', '-': '_', ' ': '_', '/': '_',
        '.': '', ',': '', '(': '', ')': ''
    }
    for old, new in replacements.items():
        name = name.replace(old, new)
    # Remplacer les underscores multiples par un seul
    name = re.sub(r'_+', '_', name)
    # Supprimer les underscores au début et à la fin
    name = name.strip('_')
    return name

# Dictionnaire principal : hex_id -> station data
stations_by_hex = {}

# Première passe : collecter toutes les stations avec l'ID hex comme clé
for feature in bus_data['features']:
    props = feature['properties']
    geom = feature['geometry']
    
    if geom['type'] == 'Point':
        hex_id = props.get('id', '')
        station_id = props.get('station_id', '')
        station_label = props.get('station_label', '')
        
        if hex_id:
            # Si pas de label, c'est un nœud intermédiaire de routage
            if not station_label:
                station_label = f"Nœud {hex_id[-8:]}"
                is_routing_node = True
            else:
                is_routing_node = False
            
            # Créer un ID propre pour la station
            if station_id:
                clean_id = clean_station_name(station_label) + '_' + station_id
            else:
                clean_id = clean_station_name(station_label) + '_' + hex_id[-8:]
            
            stations_by_hex[hex_id] = {
                "id": clean_id,
                "hex_id": hex_id,
                "station_id": station_id,
                "name": station_label,
                "lines": [],
                "importance": 2,
                "is_routing_node": is_routing_node,  # Marquer les nœuds de routage
                "coords": {
                    "geo": {
                        "lat": geom['coordinates'][1],
                        "lon": geom['coordinates'][0]
                    },
                    "schematic": {
                        "x": 0,
                        "y": 0
                    }
                },
                "label_anchor": "top"
            }

print(f"Stations créées: {len(stations_by_hex)}")

links = []
line_colors = {}  # Pour stocker les couleurs par ligne
missing_from = 0
missing_to = 0

# Deuxième passe : créer les liens à partir des LineString
for feature in bus_data['features']:
    props = feature['properties']
    geom = feature['geometry']
    
    if geom['type'] == 'LineString':
        from_hex = props.get('from', '')
        to_hex = props.get('to', '')
        lines_list = props.get('lines', [])
        
        # Vérifier que les deux stations existent
        if from_hex in stations_by_hex and to_hex in stations_by_hex:
            source_station = stations_by_hex[from_hex]
            target_station = stations_by_hex[to_hex]
            
            # Traiter chaque ligne de bus
            for line_obj in lines_list:
                line_label = line_obj.get('label', '')
                line_color = line_obj.get('color', '778186')
                
                if line_label:
                    # Ajouter la ligne aux stations si pas déjà présente
                    if line_label not in source_station['lines']:
                        source_station['lines'].append(line_label)
                    if line_label not in target_station['lines']:
                        target_station['lines'].append(line_label)
                    
                    # Stocker la couleur de la ligne
                    if line_label not in line_colors:
                        line_colors[line_label] = f"#{line_color}"
                    
                    # Créer le lien
                    links.append({
                        "source": source_station['id'],
                        "target": target_station['id'],
                        "line": line_label,
                        "color": f"#{line_color}"
                    })
        else:
            if from_hex not in stations_by_hex:
                missing_from += 1
            if to_hex not in stations_by_hex:
                missing_to += 1

print(f"Liens créés: {len(links)}")
print(f"LineString avec 'from' manquant: {missing_from}")
print(f"LineString avec 'to' manquant: {missing_to}")

# Marquer les stations importantes (3+ lignes)
for station in stations_by_hex.values():
    if len(station['lines']) >= 3:
        station['importance'] = 1

# Créer la structure finale (nettoyer les champs internes et exclure les nœuds de routage)
stations_list = []
routing_nodes_count = 0
for station in stations_by_hex.values():
    # Ne garder que les vraies stations (pas les nœuds de routage)
    if not station.get('is_routing_node', False):
        # Créer une copie sans les champs internes
        clean_station = {
            "id": station["id"],
            "name": station["name"],
            "lines": station["lines"],
            "importance": station["importance"],
            "coords": station["coords"],
            "label_anchor": station["label_anchor"]
        }
        stations_list.append(clean_station)
    else:
        routing_nodes_count += 1

output_data = {
    "stations": stations_list,
    "links": links
}

# Sauvegarder le résultat
with open('src/data/lyon_bus.json', 'w', encoding='utf-8') as f:
    json.dump(output_data, f, indent=2, ensure_ascii=False)

print("\nConversion terminée !")
print(f"Total Points traités: {len(stations_by_hex)}")
print(f"Nœuds de routage intermédiaires: {routing_nodes_count}")
print(f"Vraies stations d'arrêt: {len(stations_list)}")
print(f"Nombre de liens: {len(links)}")

# Afficher quelques statistiques
line_counts = {}
for link in links:
    line = link['line']
    line_counts[line] = line_counts.get(line, 0) + 1

print(f"\nNombre de lignes de bus différentes: {len(line_counts)}")
print(f"Lignes trouvées: {sorted(line_counts.keys())}")
print("\nTop 10 lignes par nombre de connexions:")
for line, count in sorted(line_counts.items(), key=lambda x: x[1], reverse=True)[:10]:
    print(f"  {line}: {count} connexions")