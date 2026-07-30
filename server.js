
import { Crud } from "./crud.js";

/**
 * @typedef CrudSettings
 * @type {object}
 * @property {string} name - Name of the table.
 * @property {array} columns - array of column objects.
 */
import crud_settings from './crud_settings.json' with { type: 'json' }

const crud = new Crud(crud_settings);
crud.start(9050);