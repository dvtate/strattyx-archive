import MySQLdb as mysql

'''
# for development only
rw_conn = mysql.connect(host = "127.0.0.1",
                        user = "",
                        passwd = "",
                        db = "",
                        use_unicode = True,
                        charset='utf8')

ro_conn = mysql.connect(host = "127.0.0.1",
                        user = "",
                        passwd = "",
                        db = "",
                        use_unicode = True,
                        charset='utf8')

mysql_connection_args = {
    "pool_name": "nm-pool",
    "pool_size":4,
    "database":"",
    "host":"127.0.0.1",
    "passwd":"",
    "user":"",
}
'''

# prod
rw_conn = mysql.connect(host = "",
                        user = "",
                        passwd = "",
                        db = "newsman",
                        use_unicode = True,
                        charset = "utf8")

ro_conn = mysql.connect(host = "",
                        user = "",
                        passwd = "",
                        db = "newsman",
                        use_unicode = True,
                        charset = "utf8")

mysql_connection_args = {
    "pool_name" : "nmropool",
    "pool_size" : 4,
    "database": "newsman",
    "host": "rodb.strattyx.work",
    "passwd": "strattyx_db_password",
    "user":"admin",
}
