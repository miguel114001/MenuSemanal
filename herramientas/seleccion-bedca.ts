/**
 * Qué se toma de BEDCA para el catálogo, por su código.
 *
 * Miguel aprobó la lista de platos y la regla de los cocinados el 30 de diciembre de 2026.
 */
export const PLATOS_HECHOS: ReadonlySet<string> = new Set([
  '2479', // Arroz con leche
  '2597', // Paella
  '2596', // Paella marinera
  '2616', // Fabada
  '2604', // Lasaña
  '2478', // Canelones
  '2614', // Gazpacho
  '2389', // Ensalada
  '2617', // Ensaladilla rusa
  '2589', // Pizza, precocinada
  '2268', // Croquetas de pollo
  '2620', // Empanada de carne
  '2619', // Empanadilla
  '2615', // Flamenquín
  '2569', // San jacobo, congelado
  '2587', // Rollito de primavera
  '2123', // Kebab
  '2476', // Bocadillo
  '2474', // Albondigas en conserva
  '779', // Tortilla, a la francesa
  '2483', // Crema catalana
  '681', // Café, con leche
  '1094', // Té, infusión, con leche
  '887', // Puré, de patata, con leche
]);

/** Los que se muestran primero cuando hay varios parecidos. */
export const HABITUALES: ReadonlySet<string> = new Set([
  '2127', // Huevo de gallina fresco
  '2493', // Leche de vaca, entera
  '916', // Leche, semidesnatada, pasteurizada
  '915', // Leche, desnatada, pasteurizada
  '2160', // Pan blanco, de barra
  '994', // Pollo, pechuga, con piel, crudo
  '2543', // Aceite de oliva
  '2544', // Aceite de oliva virgen extra
  '2677', // Harina de trigo
  '1117', // Pasta alimenticia, cruda
  '1065', // Lenteja, seca, cruda
  '1020', // Garbanzo, seco, crudo
  '2273', // Jamón serrano
]);

/** Cada alimento cocinado y su equivalente en crudo, que es el que se queda. */
export const COCINADO_A_CRUDO: ReadonlyMap<string, string> = new Map([
  ['2360', '2212'], // Acelgas, hervidas: Acelga, cruda
  ['2362', '2361'], // Ajo, frito: Ajo
  ['735', '736'], // Anguila, al horno: Anguila, cruda
  ['737', '736'], // Anguila, hervida: Anguila, cruda
  ['1009', '904'], // Arroz integral, hervido: Arroz integral, crudo
  ['2661', '2660'], // Arroz, hervido: Arroz
  ['742', '2134'], // Atún, al horno: Atún, crudo
  ['2135', '2134'], // Atún, plancha: Atún, crudo
  ['795', '2302'], // Bacalao, fresco, al horno: Bacalao, crudo
  ['2304', '2302'], // Bacalao, frito: Bacalao, crudo
  ['680', '682'], // Bacón, ahumado, a la parrilla: Bacon, crudo, con grasa separable
  ['730', '2370'], // Berenjena, frita, en aceite de girasol: Berenjena
  ['799', '2313'], // Bogavante, hervido: Bogavante
  ['2318', '2316'], // Boquerón, frito: Boquerón
  ['2372', '1177'], // Brécol, hervido: Brécol, crudo
  ['804', '2319'], // Caballa, al horno: Caballa, cruda
  ['2711', '2685'], // Cabrito lechal, costillar, asado: Cabrito lechal, costillar, crudo
  ['2377', '2376'], // Calabacín, asado: Calabacín
  ['1183', '2378'], // Calabaza, hervida: Calabaza, cruda
  ['2320', '807'], // Calamar, asado: Calamar, crudo
  ['811', '812'], // Carpa, al horno: Carpa, cruda
  ['2382', '2381'], // Cebolla, asada: Cebolla
  ['2383', '2381'], // Cebolla, hervida: Cebolla
  ['688', '2259'], // Cerdo, lomo, asado: Cerdo, lomo, crudo
  ['961', '1021'], // Cerdo, solomillo, asado: Cerdo, solomillo, crudo
  ['1178', '2400'], // Col lombarda, hervida: Lombarda
  ['2387', '859'], // Coliflor, hervida: Coliflor, congelada, cruda
  ['964', '1162'], // Conejo, entero, estofado: Conejo de granja, carne, cruda
  ['973', '1024'], // Corazón, de vaca/buey, cocido: Corazón, de vaca/buey, crudo
  ['2712', '2688'], // Cordero lechal, costillar, asado: Cordero lechal, costillar, crudo
  ['2713', '2691'], // Cordero ligero, costillar, asado: Cordero ligero, costillar, crudo
  ['974', '2693'], // Cordero, pierna, con grasa, asada: Cordero ligero, pierna, cruda
  ['2333', '815'], // Dorada, plancha: Dorada, cruda
  ['2395', '861'], // Espinaca, hervida: Espinaca, picada, congelada, cruda
  ['2337', '817'], // Gamba, hervida: Gamba roja, cruda
  ['2192', '1020'], // Garbanzo, hervido: Garbanzo, seco, crudo
  ['1045', '1175'], // Guisante, congelado, hervido: Guisante, congelado, crudo
  ['2195', '2194'], // Haba, frita: Haba, fresca
  ['1128', '1123'], // Haba, seca, remojada, hervida: Haba, seca
  ['1055', '1054'], // Harina de avena, cocida en agua: Harina de avena
  ['758', '2127'], // Huevo de gallina, escalfado: Huevo de gallina fresco
  ['759', '2127'], // Huevo de gallina, frito: Huevo de gallina fresco
  ['2126', '2127'], // Huevo de gallina, hervido, duro: Huevo de gallina fresco
  ['760', '2127'], // Huevo de gallina, pasado por agua: Huevo de gallina fresco
  ['761', '2127'], // Huevo de gallina, revuelto, con mantequilla: Huevo de gallina fresco
  ['2397', '2198'], // Judia verde, hervida: Judía verde, cruda
  ['2199', '2196'], // Judías blancas, cocidas: Judía blanca
  ['820', '2341'], // Lenguado, al horno: Lenguado
  ['2342', '2341'], // Lenguado, frito: Lenguado
  ['2343', '2341'], // Lenguado, plancha: Lenguado
  ['2200', '1065'], // Lenteja, hervida: Lenteja, seca, cruda
  ['824', '2345'], // Mejillón, hervido: Mejillon
  ['2348', '2347'], // Merluza, rebozada, frita: Merluza fresca
  ['2349', '826'], // Mero, plancha: Mero, crudo
  ['2281', '2280'], // Morcilla, frita: Morcilla
  ['827', '828'], // Mújol, al horno: Mújol, crudo
  ['2283', '2260'], // Panceta, frita: Cerdo, panceta, cruda
  ['1072', '1118'], // Pasta alimenticia, con huevo, hervida: Pasta alimenticia, con huevo, cruda
  ['1076', '1074'], // Pasta alimenticia, integral, hervida: Pasta alimenticia, integral, cruda
  ['2402', '2403'], // Patata, asada: Patata, cruda
  ['883', '2403'], // Patata, frita con aceite s/e, sin sal: Patata, cruda
  ['2404', '2403'], // Patata, hervida: Patata, cruda
  ['884', '2403'], // Patata, salteada con aceite girasol: Patata, cruda
  ['969', '976'], // Pato, entero, asado: Pato, entero, crudo
  ['990', '2288'], // Pavo, pechuga, sin piel, a la plancha: Pavo, pechuga, con piel, crudo
  ['831', '832'], // Perca, al horno: Perca, cruda
  ['834', '1174'], // Pescadilla, rebozada en harina, frita: Pescadilla, congelada, cruda
  ['2356', '835'], // Pez espada, emperador, plancha: Pez espada, crudo
  ['2410', '2409'], // Pimiento, frito: Pimiento rojo, crudo
  ['836', '837'], // Platija, al vapor: Platija, cruda
  ['2290', '2296'], // Pollo empanado, frito: Pollo, parte sin especificar
  ['980', '2292'], // Pollo, entero, con piel, asado: Pollo, entero, con piel, crudo
  ['2295', '2296'], // Pollo, frito: Pollo, parte sin especificar
  ['992', '993'], // Pollo, muslo, con piel, asado: Pollo, muslo, con piel, crudo
  ['2297', '994'], // Pollo, pechuga, plancha: Pollo, pechuga, con piel, crudo
  ['2374', '2471'], // Pulpo, hervido: Pulpo
  ['838', '2623'], // Rape, a la parrilla: Rape, crudo
  ['2624', '2623'], // Rape, plancha: Rape, crudo
  ['2628', '2626'], // Salmón, plancha: Salmón
  ['2631', '2630'], // Sardina, asada: Sardina
  ['2420', '2419'], // Seta, plancha: Seta
  ['2208', '1129'], // Soja, frita: Soja, seca, cruda
  ['1122', '1129'], // Soja, seca, remojada, hervida: Soja, seca, cruda
  ['1085', '1084'], // Sémola de trigo, hervida: Sémola de trigo, cruda
  ['989', '2315'], // Ternera, parte s/e, asada: Ternera, parte sin especificar, cruda, con grasa separable
  ['984', '1029'], // Ternera, solomillo, asado: Ternera, solomillo, sin grasa, crudo
  ['2422', '2421'], // Tomate, asado: Tomate
  ['996', '981'], // Vaca/buey, solomillo, a la plancha: Vaca/buey, solomillo, crudo
]);
