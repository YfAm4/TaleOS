import sqlite3
conn = sqlite3.connect('taleos.db')
cursor = conn.cursor()
cursor.execute('SELECT * FROM characters')
rows = cursor.fetchall()
for row in rows:
    print(row)
