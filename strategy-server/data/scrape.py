
import newspaper; # https://newspaper.readthedocs.io/en/latest/
import sys;
import json;
import multiprocessing;

'''
# need to run once to download natural langauge toolkit
import nltk
nltk.download('punkt')
''';

nlp = sys.argv[1] == '0';
urls = json.loads(sys.argv[2]);

def get_data(url):
    try:
        article = newspaper.Article(url);
        article.download();
        article.parse();
        if not article.text:
            with open("/tmp/badurls.txt", 'a') as f:
                f.write(sys.argv[1] + "\n");
            return None;
        else:
            return {
                "text" : article.text,
                "date" : article.date,
            };

    except: # null on error
        with open("/tmp/badurls.txt", 'a') as f:
            f.write("\n" + sys.argv[1] + "\n");
        return None;


def get_data_nlp(url):
    try:
        article = newspaper.Article(url);
        article.download();
        article.parse();
        article.nlp();
        if not article.text:
            return None;
        else:
            return {
                "text" : article.text,
                "date" : article.date,
                "summary" : article.summary,
                "keywords" : '\n'.join(article.keywords),
            };
    except: # null on error
        with open("/tmp/badurls.txt", 'a') as f:
            f.write("\n" + sys.argv[1] + "\n");
        return None;


# number of processes to use
procs = multiprocessing.cpu_count();
if len(urls) > procs:
    procs *= 2;

pool = multiprocessing.Pool(processes = 4);
print(json.dumps(pool.map(get_data_nlp if nlp else get_data, urls)));
