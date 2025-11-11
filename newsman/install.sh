# install system dependencies
sudo yum install mariadb mariadb-devel python3

# install runtime depenencies
sudo pip3 install ujson newspaper3k flask mysql regex mysql-connector fuzzywuzzy[speedup] feedparser

# download nlp toolkit
python3 -c "import nltk; nltk.download('punkt')"

# install forever monitor system stuff
npm install
