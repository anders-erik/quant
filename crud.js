
import express from 'express';
import sqlite from 'node:sqlite';

import fs from 'fs';
import path from 'node:path';



const DB_PATH = "/prod/quant/db.sqlite";
const dirPath = path.dirname(DB_PATH);
fs.mkdirSync(dirPath, { recursive: true });

const DB = new sqlite.DatabaseSync(DB_PATH);




export class Table
{
    table_name = "";
    table_columns = [];

    table_columns_non_id = [];
    insert_string = "";

    constructor(table_config)
    {
        // console.log("Table constructor called with table_config: ", table_config);
        this.table_name = table_config.name;
        this.table_columns = table_config.columns;

        // console.log(this.table_columns);
        // console.log(this.util_get_column_names());

        console.log(`PdhdTable constructor called with table_name=${this.table_name}, table_columns=[${this.table_columns}]`);
        
        // if(!Object.hasOwn(this.table_columns, "id")) throw new Error("Table columns must include an 'id' column");
        // this.table_columns = table_columns;
        
        // this.table_columns_non_id = this.table_columns.filter(col => col !== "id");
        this.insert_string = this.util_get_column_names().map(column => `${column} = ?`).join(", ");

        this.create_table();
    }

    util_get_column_names()
    {
        const column_names = [];

        for(const column_obj of this.table_columns)
            column_names.push(column_obj.name);

        // return Object.keys(this.table_columns);
        return column_names;
    }

    create_table()
    {
        let columns_string = "id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER DEFAULT (unixepoch()), updated_at INTEGER DEFAULT (unixepoch()) ";

        // loop object entries
        for(const column_obj of this.table_columns)
        {
            columns_string += `, ${column_obj.name} ${column_obj.type} DEFAULT ${column_obj.default_value}`;
        }

        const create_table_string = `CREATE TABLE IF NOT EXISTS ${this.table_name} ( ${columns_string} );`;
        console.log(`create_string: ${create_table_string}`);

        const stmt = DB.prepare(create_table_string);
        stmt.run();
    }


    select_all()
    {
        const stmt = DB.prepare(`SELECT * FROM ${this.table_name}`);
        return stmt.all();
    }

    select_by_id(id)
    {
        const stmt = DB.prepare(`SELECT * FROM ${this.table_name} WHERE id = ?`);
        return stmt.get(id);
    }

    insert_default()
    {
        const stmt = DB.prepare(`
            INSERT INTO ${this.table_name} DEFAULT VALUES
        `);
        const info = stmt.run();

        // get the last inserted item
        const last_item_stmt = DB.prepare(`SELECT * FROM ${this.table_name} WHERE id = ?`);
        const last_item = last_item_stmt.get(info.lastInsertRowid);
        return last_item;
    }

    update_with_object(obj)
    {
        const update_string = `UPDATE ${this.table_name} SET ${this.insert_string}, updated_at = (unixepoch()) WHERE id = ?`;
        console.log(`update_string: ${update_string}`);
        const stmt = DB.prepare(update_string);
        // Drop id from body and then create an array of values in the order of TABLE_NON_ID_COLUMNS
        const values = this.table_columns_non_id.map(col => obj[col]);
        // console.log(`Updating item with id: ${pdf_object.id}, values: ${values}`);

        const info = stmt.run(...this.table_columns_non_id.map(col => obj[col]), obj.id);

        return obj;
    }

    delete_by_id(id)
    {
        const stmt = DB.prepare(`DELETE FROM ${this.table_name} WHERE id = ?`);
        const info = stmt.run(id);
    }
    
};

/** Controller for the CRUD endpoints for a specific table */
class Controller
{
    table_config;
    table;

    constructor(table_config)
    {
        this.table_config = table_config;
        // console.log(`PdhdController initialized with table_config: ${JSON.stringify(table_config)}`);
        this.table = new Table(table_config);
        // console.log(`PdhdController initialized with db_table: ${JSON.stringify(this.db_table)}`);


        // Bind instance methods once so `this` is stable in Express handlers
        this.get_all = this.get_all.bind(this);
        this.get = this.get.bind(this);
        this.post = this.post.bind(this);
        this.put = this.put.bind(this);
        this.delete = this.delete.bind(this);
    }

    get_all(req, res)
    {
        try {
            res.json(this.table.select_all());
        }
        catch (error) {
            console.error('Error retrieving all items:', error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    get(req, res)
    {
        const id = req.params.id;
        try {
            if (!id) throw new Error('ID parameter is missing');
            res.json(this.table.select_by_id(id));
        }
        catch (error) {
            console.error(`Error retrieving item with id=${id}:`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    post(req, res)
    {
        try {
            res.json(this.table.insert_default());
        }
        catch (error) {
            console.error(`Error posting new pdf row.`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    put(req, res)
    {
        console.log("lololol");
        const body = req.body;

        try {
            if(!body) throw new Error('Request body is missing');
            res.json(this.table.update_with_object(body));
        }
        catch (error) {
            console.error(`Error updating new pdf row with object=${body}`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
    
    delete(req, res)
    {
        const id = req.params.id;
        try {
            if (!id) throw new Error('ID parameter is missing');
            this.table.delete_by_id(id);
            res.status(200).json({ message: `PDF item deleted successfully` });
        }
        catch (error) {
            console.error(`Error deleting item with id=${id}:`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
};


export class Crud
{
    express;

    log_req_path_enabled = true;
    cors_enabled = true;

    crud_config;

    constructor(crud_config)
    {
        this.crud_config = crud_config;

        this.express = express();
        this.express.use(express.json());

        if( this.log_req_path_enabled )
        {
            this.express.use((req, res, next) => {
                console.log(`${req.method} ${req.url}`);
                next();
            });
        }

        if( this.cors_enabled )
        {
            this.express.use((req, res, next) => {
                res.header('Access-Control-Allow-Origin', '*');
                res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
                res.header('Access-Control-Allow-Headers', 'Content-Type');
                next();
            });
        }

        // loop through the table_config and create a Table instance for each table
        for(const table_config of this.crud_config.tables)
        {
            // console.log(table);
            // const table_instance = new Table(table);
            const controller = new Controller(table_config);

            // Create the CRUD endpoints for the table
            this.express.get(`/${table_config.name}`, controller.get_all);
            this.express.get(`/${table_config.name}/:id`, controller.get);
            this.express.post(`/${table_config.name}`, controller.post);
            this.express.put(`/${table_config.name}`, controller.put);
            this.express.delete(`/${table_config.name}/:id`, controller.delete);
        }

    }

    start(port)
    {
        this.express.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        });
    }
};