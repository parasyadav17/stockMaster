// scripts/init-database.js
const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const connection = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true
});

console.log('Initializing StockMaster database...');

connection.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL:', err);
    process.exit(1);
  }

  console.log('Connected to MySQL server');

  const dbName = process.env.DB_NAME || 'stockmaster';
  connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``, (err) => {
    if (err) {
      console.error('Error creating database:', err);
      connection.end();
      process.exit(1);
    }

    console.log(`Database '${dbName}' created or already exists`);

    connection.query(`USE \`${dbName}\``, (err) => {
      if (err) {
        console.error('Error selecting database:', err);
        connection.end();
        process.exit(1);
      }

      try {
        // ---------- SCHEMA ----------
        const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
        let schema = fs.readFileSync(schemaPath, 'utf8');

        // Fix common SQL issues
        schema = schema.replace(/\bON\s+SET\s+NULL\b/gi, 'ON DELETE SET NULL');
        // Some MySQL versions don't support CREATE INDEX IF NOT EXISTS
        schema = schema.replace(/CREATE\s+INDEX\s+IF\s+NOT\s+EXISTS/gi, 'CREATE INDEX');
        schema = schema.replace(/CREATE\s+UNIQUE\s+INDEX\s+IF\s+NOT\s+EXISTS/gi, 'CREATE UNIQUE INDEX');
        schema = schema.replace(/CREATE\s+FULLTEXT\s+INDEX\s+IF\s+NOT\s+EXISTS/gi, 'CREATE FULLTEXT INDEX');
        // Remove any "INDEX IF NOT EXISTS" variants
        schema = schema.replace(/INDEX\s+IF\s+NOT\s+EXISTS/gi, 'INDEX');

        connection.query(schema, (err) => {
          if (err) {
            console.error('Error executing schema:', err);
            if (err.sql) {
              console.error('\n--- Failed SQL fragment (preview) ---\n', err.sql.substring(0, 1000));
            }
            connection.end();
            process.exit(1);
          }

          console.log('Schema executed successfully');

          // ---------- STORED PROCEDURES ----------
          const proceduresPath = path.join(__dirname, '..', 'database', 'stored_procedures.sql');
          let procedures = '';
          if (fs.existsSync(proceduresPath)) {
            procedures = fs.readFileSync(proceduresPath, 'utf8');

            // 1) Remove DELIMITER lines (client directive)
            procedures = procedures.replace(/^\s*DELIMITER\s+\S+\s*$/gmi, '');

            // 2) Convert common custom terminators into standard ';' after END:
            //    Replace "END //", "END $$" (and variants) with "END;" so procedure terminators become valid SQL.
            procedures = procedures.replace(/END\s*\/\/\s*(\r?\n|$)/gi, 'END;\n');
            procedures = procedures.replace(/END\s*\$\$\s*(\r?\n|$)/gi, 'END;\n');

            // 3) In case procedures use '//' or '$$' on a separate line as delimiter, convert those to semicolons.
            //    We take care to not touch inner semicolons inside procedure bodies.
            procedures = procedures.replace(/(^|\r?\n)\s*\/\/\s*(\r?\n|$)/g, ';\n');
            procedures = procedures.replace(/(^|\r?\n)\s*\$\$\s*(\r?\n|$)/g, ';\n');

            // 4) Remove stray 'DELIMITER' tokens that might remain
            procedures = procedures.replace(/\bDELIMITER\b/gi, '');

            // Trim whitespace
            procedures = procedures.trim();
          }

          // Execute procedures if any content remains
          if (procedures.length > 0) {
            connection.query(procedures, (err) => {
              if (err) {
                console.error('Error executing stored procedures:', err);
                if (err.sql) {
                  console.error('\n--- Failed procedures SQL fragment (preview) ---\n', err.sql.substring(0, 2000));
                }
                connection.end();
                process.exit(1);
              }

              console.log('Stored procedures created successfully');

              // ---------- SEED DATA ----------
              handleSeed();
            });
          } else {
            console.log('No stored procedures file found or file empty — skipping procedures step.');
            // still run seeds
            handleSeed();
          }

          function handleSeed() {
            const seedPath = path.join(__dirname, '..', 'database', 'seed_data.sql');
            let seed = '';
            if (fs.existsSync(seedPath)) {
              seed = fs.readFileSync(seedPath, 'utf8');
              seed = seed.trim();
            }

            if (seed.length > 0) {
              connection.query(seed, (err) => {
                if (err) {
                  console.error('Error executing seed data:', err);
                  if (err.sql) {
                    console.error('\n--- Failed seed SQL fragment (preview) ---\n', err.sql.substring(0, 1000));
                  }
                  connection.end();
                  process.exit(1);
                }

                console.log('Seed data loaded successfully');
                finish();
              });
            } else {
              console.log('No seed file found or file empty — skipping seed step.');
              finish();
            }
          }

          function finish() {
            console.log('\nDatabase initialization complete!');
            console.log('\nDefault credentials:');
            console.log('  Login ID: admin');
            console.log('  Password: admin123 (change in production!)');
            console.log('\nPlease update the .env file with your database credentials.');
            connection.end();
          }
        });
      } catch (readErr) {
        console.error('Error reading SQL files:', readErr);
        connection.end();
        process.exit(1);
      }
    });
  });
});
