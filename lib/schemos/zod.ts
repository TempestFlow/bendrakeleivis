// Zod su lietuviškais numatytaisiais klaidų pranešimais. Mūsų taisyklės turi savo tekstus
// iš kalbos failo, bet jei kurio nors pranešimo nenurodėme, naudotojas vis tiek gaus
// lietuvišką, o ne angliško teksto klaidą (N1.1). Formų schemos importuoja z iš čia.
import { z } from "zod";

z.config(z.locales.lt());

export { z };
